#!/usr/bin/env node
// cse — Color System Engine CLI (working title).
//   cse build --seed <color> [--config file.json] --out <dir> [--adapter id,id]
//             [--force] [--fail-on-warn]
//   cse check --seed <color> [--config file.json] [--json] [--fail-on-warn]
// Exit codes: 0 gates pass (warnings allowed unless --fail-on-warn),
// 1 gate fail, 2 usage/IO error. build writes nothing when gates fail
// unless --force is given (exit code still reports the failure).
import { realpathSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as solver from '../solver/index.js';
import * as validator from '../validator/index.js';

// Namespace imports: if solver/validator are not built yet, the CLI still
// reports usage errors (exit 2) instead of crashing on a missing export.
const buildSystem = (solver as { buildSystem?: unknown }).buildSystem as
  ((config: never) => unknown) | undefined;
const validateSystem = (validator as { validateSystem?: unknown }).validateSystem as
  ((system: never) => unknown) | undefined;
import {
  adapters, categoricalReport, type CategoricalReport, type ColorSystem,
} from '../adapters/index.js';

interface Validation {
  gates: { pass: number; warn: number; fail: number };
  pairs: Array<Record<string, unknown>>;
  diagnostics: Array<Record<string, unknown>>;
}
const USAGE = `Usage:
  cse build --seed <color> [--config file.json] --out <dir> [--adapter id,id] [--force] [--fail-on-warn]
  cse check --seed <color> [--config file.json] [--json] [--fail-on-warn]
Adapters: ${adapters.map((a) => a.id).join(', ')}
Exit codes: 0 pass (warn allowed unless --fail-on-warn), 1 gate fail, 2 usage/IO error
build writes nothing on gate fail unless --force (exit code still 1).`;

class UsageError extends Error {}

function parseArgs(argv: string[]): { command: string; opts: Map<string, string | true> } {
  const [command, ...rest] = argv;
  if (!command || command === '--help' || command === '-h' || command === 'help') {
    throw new UsageError(USAGE);
  }
  if (command !== 'build' && command !== 'check') {
    throw new UsageError(`Unknown command "${command}".\n${USAGE}`);
  }
  const valueFlags = new Set(['--seed', '--config', '--out', '--adapter']);
  const boolFlags = new Set(['--json', '--force', '--fail-on-warn']);
  const opts = new Map<string, string | true>();
  for (let i = 0; i < rest.length; i++) {
    const flag = rest[i] ?? '';
    if (boolFlags.has(flag)) { opts.set(flag, true); continue; }
    if (!valueFlags.has(flag)) throw new UsageError(`Unknown flag "${flag}".\n${USAGE}`);
    const value = rest[++i];
    if (!value || value.startsWith('--')) throw new UsageError(`Flag ${flag} needs a value.\n${USAGE}`);
    opts.set(flag, value);
  }
  return { command, opts };
}

async function loadConfig(opts: Map<string, string | true>): Promise<Record<string, unknown>> {
  let config: Record<string, unknown> = {};
  const configPath = opts.get('--config');
  if (typeof configPath === 'string') {
    let raw: string;
    try { raw = await readFile(configPath, 'utf8'); }
    catch { throw new UsageError(`Cannot read config file: ${configPath}`); }
    try { config = JSON.parse(raw) as Record<string, unknown>; }
    catch { throw new UsageError(`Config file is not valid JSON: ${configPath}`); }
    if (!config || typeof config !== 'object' || Array.isArray(config)) {
      throw new UsageError(`Config must be a JSON object: ${configPath}`);
    }
  }
  const seed = opts.get('--seed');
  if (typeof seed === 'string') config.seed = seed;
  if (typeof config.seed !== 'string' || !config.seed) {
    throw new UsageError(`A seed is required (--seed <color> or "seed" in config).\n${USAGE}`);
  }
  return config;
}

function buildAndValidate(config: Record<string, unknown>): { system: ColorSystem; result: Validation } {
  if (typeof buildSystem !== 'function' || typeof validateSystem !== 'function') {
    throw new UsageError('Solver/validator modules are not built yet (buildSystem/validateSystem unavailable).');
  }
  let system: ColorSystem;
  try {
    system = buildSystem(config as never) as ColorSystem;
  } catch (err) {
    throw new UsageError(`Invalid config/seed: ${err instanceof Error ? err.message : String(err)}`);
  }
  const result = validateSystem(system as never) as Validation;
  if (!result?.gates) throw new UsageError('Validator returned no gates.');
  return { system, result };
}

function printChart(
  chart: { light: CategoricalReport; dark: CategoricalReport },
  out: (s: string) => void,
): void {
  for (const mode of ['light', 'dark'] as const) {
    const r = chart[mode];
    out(`Chart (${mode}): ${r.count} series, min CVD deltaEOK ${r.separation.minCvdDeltaE} `
      + `(threshold ${r.separation.threshold}), background min ${r.background.minContrast}:1 `
      + `(needs ${r.background.threshold}:1) — passes=${r.passes}`);
    for (const warning of r.warnings) out(`  WARN ${warning}`);
  }
}

function printReport(
  result: Validation, out: (s: string) => void,
  chart?: { light: CategoricalReport; dark: CategoricalReport },
): void {
  const { pass, warn, fail } = result.gates;
  out(`Gates: ${pass} pass, ${warn} warn, ${fail} fail`);
  for (const pair of result.pairs ?? []) {
    const status = String(pair.status ?? pair.result ?? '');
    if (status !== 'fail' && status !== 'warn' && pair.pass !== false) continue;
    const label = `${String(pair.contractId ?? pair.id ?? 'pair')} (${String(pair.mode ?? '')}) ${String(pair.foreground ?? '?')} on ${String(pair.background ?? '?')}`;
    const metric = typeof pair.contrast === 'number' ? pair.contrast
      : typeof pair.metric === 'number' ? pair.metric : undefined;
    const min = typeof pair.minContrast === 'number' ? pair.minContrast
      : typeof pair.threshold === 'number' ? pair.threshold : undefined;
    out(`  ${status === 'warn' ? 'WARN' : 'FAIL'} ${label}`
      + (metric !== undefined && min !== undefined ? ` — ${metric.toFixed(2)}:1, needs ${min}:1` : ''));
  }
  for (const d of result.diagnostics ?? []) {
    if (d.severity === 'info') continue;
    out(`  ${String(d.severity).toUpperCase()} ${String(d.title ?? d.id ?? 'diagnostic')}`
      + (d.detail ? ` — ${String(d.detail)}` : ''));
  }
  if (chart) printChart(chart, out);
  out(fail > 0 ? 'Result: FAIL' : warn > 0 ? 'Result: PASS with warnings' : 'Result: PASS');
}

export async function run(
  argv: string[],
  io: { out?: (s: string) => void; err?: (s: string) => void } = {},
): Promise<number> {
  const out = io.out ?? ((s: string) => console.log(s));
  const err = io.err ?? ((s: string) => console.error(s));
  try {
    const { command, opts } = parseArgs(argv);
    const config = await loadConfig(opts);
    // Validate build usage before solving, so usage errors are always exit 2.
    let outDir = '';
    let selected = adapters;
    if (command === 'build') {
      const outOpt = opts.get('--out');
      if (typeof outOpt !== 'string') throw new UsageError(`build needs --out <dir>.\n${USAGE}`);
      outDir = outOpt;
      const requested = typeof opts.get('--adapter') === 'string'
        ? [...new Set(String(opts.get('--adapter')).split(',').map((s) => s.trim()).filter(Boolean))]
        : adapters.map((a) => a.id);
      if (requested.length === 0) {
        throw new UsageError(
          `--adapter needs at least one adapter id. Valid: ${adapters.map((a) => a.id).join(', ')}\n${USAGE}`);
      }
      selected = requested.map((id) => {
        const adapter = adapters.find((a) => a.id === id);
        if (!adapter) {
          throw new UsageError(`Unknown adapter "${id}". Valid: ${adapters.map((a) => a.id).join(', ')}`);
        }
        return adapter;
      });
    }
    const { system, result } = buildAndValidate(config);
    const chart = categoricalReport(system);
    const chartWarn = !chart.light.passes || !chart.dark.passes;
    const gateFailed = result.gates.fail > 0
      || (Boolean(opts.get('--fail-on-warn')) && (result.gates.warn > 0 || chartWarn));
    if (command === 'check') {
      if (opts.get('--json')) out(JSON.stringify({ ...result, categorical: chart }, null, 2));
      else printReport(result, out, chart);
      return gateFailed ? 1 : 0;
    }
    if (gateFailed && !opts.get('--force')) {
      printReport(result, out, chart);
      out('Nothing written: gates failed. Fix the system or pass --force to write anyway.');
      return 1;
    }
    let written = 0;
    for (const adapter of selected) {
      for (const file of adapter.export(system)) {
        const dest = join(outDir, file.filename);
        await mkdir(dirname(dest), { recursive: true });
        await writeFile(dest, file.content, 'utf8');
        out(`wrote ${dest}`);
        written++;
      }
    }
    out(`Built ${written} file(s) from ${selected.length} adapter(s) into ${outDir}`);
    printReport(result, out, chart);
    return gateFailed ? 1 : 0;
  } catch (e) {
    if (e instanceof UsageError) {
      // Bare help request prints usage and exits 0 only when explicitly asked.
      if ((argv[0] === '--help' || argv[0] === '-h' || argv[0] === 'help') && e.message === USAGE) {
        out(USAGE); return 0;
      }
      err(e.message); return 2;
    }
    err(`Error: ${e instanceof Error ? e.message : String(e)}`);
    return 2;
  }
}

// Resolve symlinks: npm installs the `cse` bin as a symlink, so argv[1]
// is node_modules/.bin/cse, not this file's real path.
let invokedAs = '';
try {
  invokedAs = process.argv[1] ? pathToFileURL(realpathSync(process.argv[1])).href : '';
} catch { invokedAs = ''; }
if (import.meta.url === invokedAs) {
  process.exitCode = await run(process.argv.slice(2));
}
