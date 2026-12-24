/**
 * @cse/validator — declared-pair-graph validation with pass/warn/fail
 * gates. There is deliberately NO numeric health score: an unexplained
 * weighting reads as marketing (BLUEPRINT gap 5). Every diagnostic carries
 * metric vs threshold and, where a safe automatic change exists, a
 * smallest-change fix patch that respects locks and pins.
 *
 * Contracts are generated from role jobs, not a cross-product: step 11 on
 * steps 1-2, step 12 on steps 1-5, step 8 border on steps 1-2, on-solid on
 * steps 9-10, neutral text additionally on every family step 3. Disabled
 * (neutral step 8 text on step 3) is a legibility contract: WCAG exempts
 * inactive components, so below threshold is a warning, never a failure.
 *
 * Contrast is measured on the rendered hex values as shipped, never on
 * authored out-of-gamut OKLCH.
 */
import {
  contrastRatio,
  deltaEOK,
  gamutMapSrgb,
  inDisplayP3,
  inSrgb,
  maxChroma,
  normalizeHue,
  oklchToHex,
  parseColor,
  simulateCvd,
} from '@cse/core';
import type { CvdType, Oklch } from '@cse/core';
import { buildSystem, FAMILIES, MODES } from '@cse/solver';
import type {
  ColorSystem,
  FamilyName,
  ModeKey,
  StepColor,
  SystemConfig,
} from '@cse/solver';

export type ContractKind = 'text' | 'large-text' | 'non-text' | 'legibility';

export interface PairContract {
  id: string;
  /** Token ref "family.step" or "on.family.step", resolved per mode. */
  foreground: string;
  background: string;
  minContrast: number;
  kind: ContractKind;
  modes: ModeKey[];
  state?: string;
}

export type PairStatus = 'pass' | 'warn' | 'fail';

export interface PairResult {
  contractId: string;
  mode: ModeKey;
  foreground: string;
  background: string;
  kind: ContractKind;
  state?: string;
  /** Measured WCAG 2.2 contrast ratio on rendered hex. */
  metric: number;
  threshold: number;
  status: PairStatus;
}

export interface Diagnostic {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  detail: string;
  metric?: number;
  threshold?: number;
  fix?: { description: string; patch: Partial<SystemConfig> };
}

export interface ValidationResult {
  /**
   * Pass/warn/fail counts: every declared pair result, plus non-pair
   * diagnostics (error = fail, warning = warn; info is not counted).
   * Pair-derived diagnostics are not double-counted.
   */
  gates: { pass: number; warn: number; fail: number };
  pairs: PairResult[];
  diagnostics: Diagnostic[];
}

export interface ValidateOptions {
  contracts?: PairContract[];
  modes?: ModeKey[];
  /** Simulated deltaEOK below which semantic solids warn as confusable. */
  cvdThreshold?: number;
  /**
   * Rebuild the system with each suggested fix patch and withdraw any
   * patch that does not verify (default true). A patch is never suggested
   * when applying it would increase gate failures.
   */
  verifyFixes?: boolean;
}

const SEMANTIC_FAMILIES: readonly FamilyName[] = ['success', 'warning', 'danger', 'info'];
const CVD_TYPES: readonly CvdType[] = ['protan', 'deutan', 'tritan'];
const DEFAULT_CVD_THRESHOLD = 0.07;

const NORMAL_MODES: ModeKey[] = ['light', 'dark'];
const HC_MODES: ModeKey[] = ['light-high-contrast', 'dark-high-contrast'];

/**
 * Declared pair graph generated from role jobs (architecture.md).
 *
 * Thresholds follow WCAG 2.2: normal modes are AA (text 4.5, large-text
 * and non-text 3.0); high-contrast modes are AAA-grade (text 7.0,
 * large-text and non-text 4.5). On-solid button labels are normal text
 * at AA and large-text (bold label) at AAA, because a mid-lightness
 * solid cannot reach 7:1 against any label color — claiming otherwise
 * would fail every vivid brand. Disabled stays legibility-only.
 */
export function defaultContracts(): PairContract[] {
  const contracts: PairContract[] = [];
  const seen = new Set<string>();
  const add = (c: PairContract): void => {
    const key = `${c.foreground}|${c.background}|${c.kind}|${c.modes.join(',')}|${c.minContrast}`;
    if (seen.has(key)) return;
    seen.add(key);
    contracts.push(c);
  };
  // [modes, idSuffix, textThreshold, nonTextThreshold, onSolidKind, onSolidThreshold]
  const groups: [ModeKey[], string, number, number, ContractKind, number][] = [
    [NORMAL_MODES, '', 4.5, 3.0, 'text', 4.5],
    [HC_MODES, '.hc', 7.0, 4.5, 'large-text', 4.5],
  ];

  for (const [modes, suffix, text, nonText, onKind, onThreshold] of groups) {
    for (const family of FAMILIES) {
      for (const bg of [1, 2]) {
        add({
          id: `${family}.11-on-${family}.${bg}${suffix}`,
          foreground: `${family}.11`, background: `${family}.${bg}`,
          minContrast: text, kind: 'text', modes,
        });
      }
      for (const bg of [1, 2, 3, 4, 5]) {
        add({
          id: `${family}.12-on-${family}.${bg}${suffix}`,
          foreground: `${family}.12`, background: `${family}.${bg}`,
          minContrast: text, kind: 'text', modes,
        });
      }
      for (const bg of [1, 2]) {
        add({
          id: `${family}.8-on-${family}.${bg}${suffix}`,
          foreground: `${family}.8`, background: `${family}.${bg}`,
          minContrast: nonText, kind: 'non-text', modes,
        });
      }
      for (const step of [9, 10]) {
        add({
          id: `on-${family}.${step}${suffix}`,
          foreground: `on.${family}.${step}`, background: `${family}.${step}`,
          minContrast: onThreshold, kind: onKind, modes,
        });
      }
    }

    // Neutral text on every family's soft tint surface (step 3).
    for (const family of FAMILIES) {
      for (const step of [11, 12]) {
        add({
          id: `neutral.${step}-on-${family}.3${suffix}`,
          foreground: `neutral.${step}`, background: `${family}.3`,
          minContrast: text, kind: 'text', modes,
        });
      }
    }

    // Disabled text: legibility only, never a gate failure (WCAG inactive
    // component exemption, research-notes section 2).
    add({
      id: `neutral.disabled-on-neutral.3${suffix}`,
      foreground: 'neutral.8', background: 'neutral.3',
      minContrast: nonText, kind: 'legibility', modes, state: 'disabled',
    });
  }

  return contracts;
}

// ---------------------------------------------------------------------------
// Token resolution
// ---------------------------------------------------------------------------

interface ResolvedToken {
  hex: string;
  stepColor?: StepColor;
  family: FamilyName;
  step: number;
  onSolid: boolean;
}

function resolveToken(
  system: ColorSystem, mode: ModeKey, ref: string,
): ResolvedToken | null {
  const match = /^(on\.)?([a-z]+)\.(\d{1,2})$/.exec(ref);
  if (!match) return null;
  const family = match[2] as FamilyName;
  const step = Number(match[3]);
  if (!FAMILIES.includes(family) || step < 1 || step > 12) return null;
  const stepColor = system.modes[mode]?.[family]?.[step - 1];
  if (!stepColor) return null;
  const onSolid = match[1] !== undefined;
  const hex = onSolid ? stepColor.onHex : stepColor.hex;
  if (!hex) return null;
  return { hex, stepColor, family, step, onSolid };
}

function angleDiff(from: number, to: number): number {
  const d = normalizeHue(to - from);
  return d > 180 ? d - 360 : d;
}

const fmt = (n: number): string => n.toFixed(2);

// ---------------------------------------------------------------------------
// Fix patches (smallest change, locks/pins respected)
// ---------------------------------------------------------------------------

/**
 * Smallest L change (hue held) that makes `fg` pass against `bgHex`,
 * returned as a pin patch for the foreground step. Pins are never
 * overridden: if the foreground (or the solid under an on-solid color) is
 * already pinned, no automatic patch is offered.
 */
function pairFix(
  system: ColorSystem,
  contract: PairContract,
  fg: ResolvedToken,
  bgHex: string,
): Diagnostic['fix'] {
  const pins = system.config.pins;
  const pinKey = `${fg.family}-${fg.step}`;
  if (pins[pinKey] !== undefined) {
    return {
      description: `${pinKey} is pinned exact; adjust or remove that pin manually to fix this pair.`,
      patch: {},
    };
  }
  const base: Oklch | undefined = fg.onSolid
    ? parseColor(fg.hex) ?? undefined
    : fg.stepColor?.oklch;
  if (!base) return undefined;

  // For on-solid failures the movable color is the solid itself; moving
  // its L away from the on-solid color is the smallest change.
  const movable: Oklch = fg.onSolid
    ? (fg.stepColor?.oklch ?? base)
    : base;
  const measure = (l: number): number => {
    const c = Math.min(movable.c, maxChroma(l, movable.h) * 0.98);
    const hex = oklchToHex({ l, c, h: movable.h });
    return fg.onSolid ? contrastRatio(fg.hex, hex) : contrastRatio(hex, bgHex);
  };
  let bestL: number | null = null;
  for (let d = 0.002; d <= 1 && bestL === null; d += 0.002) {
    for (const candidate of [movable.l - d, movable.l + d]) {
      if (candidate < 0.02 || candidate > 0.99) continue;
      if (measure(candidate) >= contract.minContrast + 0.04) {
        bestL = candidate;
        break;
      }
    }
  }
  if (bestL === null) {
    return {
      description: 'No lightness change alone fixes this pair; change the seed or the pin set manually.',
      patch: {},
    };
  }
  const c = Math.min(movable.c, maxChroma(bestL, movable.h) * 0.98);
  const hex = oklchToHex({ l: bestL, c, h: movable.h });
  return {
    description: `Pin ${pinKey} to ${hex} (lightness ${movable.l.toFixed(3)} -> ${bestL.toFixed(3)}, hue held; pins apply in all modes, so re-validate after applying).`,
    patch: { pins: { ...pins, [pinKey]: hex } },
  };
}

/** Strip any fix patch field that would override a lock. */
function respectLocks(
  system: ColorSystem, fix: Diagnostic['fix'],
): Diagnostic['fix'] {
  if (!fix) return fix;
  const locks = system.config.locks;
  const patch: Partial<SystemConfig> = { ...fix.patch };
  if (locks.seed) delete patch.seed;
  if (locks.harmony) delete patch.harmony;
  if (locks.neutralTemperature) delete patch.neutralTemperature;
  if (locks.energy) delete patch.energy;
  return { description: fix.description, patch };
}

// ---------------------------------------------------------------------------
// Non-pair checks
// ---------------------------------------------------------------------------

function cvdDiagnostics(system: ColorSystem, threshold: number): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  // Worst simulated distance per (pair, deficiency) across modes.
  const worst = new Map<string, { metric: number; mode: ModeKey }>();
  for (const mode of MODES) {
    for (let i = 0; i < SEMANTIC_FAMILIES.length; i++) {
      for (let j = i + 1; j < SEMANTIC_FAMILIES.length; j++) {
        const a = SEMANTIC_FAMILIES[i] as FamilyName;
        const b = SEMANTIC_FAMILIES[j] as FamilyName;
        const solidA = system.modes[mode]?.[a]?.[8]?.hex;
        const solidB = system.modes[mode]?.[b]?.[8]?.hex;
        if (!solidA || !solidB) continue;
        for (const type of CVD_TYPES) {
          const metric = deltaEOK(simulateCvd(solidA, type), simulateCvd(solidB, type));
          const key = `${a}|${b}|${type}`;
          const prev = worst.get(key);
          if (!prev || metric < prev.metric) worst.set(key, { metric, mode });
        }
      }
    }
  }
  for (const [key, { metric, mode }] of worst) {
    if (metric >= threshold) continue;
    const [a, b, type] = key.split('|');
    diagnostics.push({
      id: `cvd.${a}-${b}.${type}`,
      severity: 'warning',
      title: `${a} and ${b} solids are confusable under ${type} simulation`,
      detail:
        `Simulated deltaEOK ${fmt(metric)} in ${mode} mode is below ${fmt(threshold)} ` +
        `(Machado et al. 2009 severity 1.0${type === 'tritan' ? ', tritan model approximate' : ''}). ` +
        'Never rely on color alone for semantic meaning: pair with icon or text label.',
      metric,
      threshold,
      fix: {
        description: 'Add a non-color signal (icon/label) wherever these meanings appear; no palette patch is offered because hue-shifting a reserved semantic anchor would break its meaning.',
        patch: {},
      },
    });
  }
  return diagnostics;
}

function gamutDiagnostics(system: ColorSystem): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  for (const mode of MODES) {
    for (const family of FAMILIES) {
      for (const stepColor of system.modes[mode]?.[family] ?? []) {
        const srgb = inSrgb(stepColor.oklch);
        const p3 = inDisplayP3(stepColor.oklch);
        if (srgb !== stepColor.inSrgb || p3 !== stepColor.inDisplayP3) {
          diagnostics.push({
            id: `gamut.badge.${mode}.${family}.${stepColor.step}`,
            severity: 'error',
            title: `Gamut badge is untruthful for ${family} step ${stepColor.step} (${mode})`,
            detail:
              `Badge claims sRGB=${stepColor.inSrgb}, Display-P3=${stepColor.inDisplayP3}; ` +
              `authored OKLCH measures sRGB=${srgb}, Display-P3=${p3}.`,
          });
          continue;
        }
        const rendered = parseColor(stepColor.hex);
        if (!rendered) {
          diagnostics.push({
            id: `gamut.hex.${mode}.${family}.${stepColor.step}`,
            severity: 'error',
            title: `Unparseable hex for ${family} step ${stepColor.step} (${mode})`,
            detail: `hex ${JSON.stringify(stepColor.hex)} does not parse as a color.`,
          });
          continue;
        }
        const delta = deltaEOK(rendered, gamutMapSrgb(stepColor.oklch));
        if (delta > 0.02) {
          diagnostics.push({
            id: `gamut.roundtrip.${mode}.${family}.${stepColor.step}`,
            severity: 'error',
            title: `Rendered hex does not match authored color for ${family} step ${stepColor.step} (${mode})`,
            detail:
              `deltaEOK between hex ${stepColor.hex} and the gamut-mapped authored ` +
              `color is ${fmt(delta)}, above one JND (0.02).`,
            metric: delta,
            threshold: 0.02,
          });
        }
      }
    }
  }
  return diagnostics;
}

function pinDiagnostics(system: ColorSystem): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  for (const [key, value] of Object.entries(system.config.pins)) {
    const match = /^([a-z]+)-(\d{1,2})$/.exec(key);
    const family = match?.[1] as FamilyName | undefined;
    const step = match ? Number(match[2]) : NaN;
    const pinned = parseColor(value);
    if (!family || !FAMILIES.includes(family) || step < 1 || step > 12 || !pinned) {
      diagnostics.push({
        id: `pin.invalid.${key}`,
        severity: 'error',
        title: `Invalid pin ${key}`,
        detail: `Pin ${JSON.stringify(key)}: ${JSON.stringify(value)} is not a valid "family-step" color pin.`,
      });
      continue;
    }
    for (const mode of MODES) {
      const stepColor = system.modes[mode]?.[family]?.[step - 1];
      if (!stepColor) continue;
      const delta = deltaEOK(stepColor.oklch, pinned);
      const alphaDelta = Math.abs((stepColor.oklch.alpha ?? 1) - (pinned.alpha ?? 1));
      const expectedHex = oklchToHex(pinned);
      if (delta > 0.001 || alphaDelta > 0.01
        || stepColor.hex.toUpperCase() !== expectedHex.toUpperCase()) {
        diagnostics.push({
          id: `pin.moved.${mode}.${key}`,
          severity: 'error',
          title: `Pin ${key} was overridden in ${mode} mode`,
          detail:
            `Pinned ${value} (${expectedHex}) but step renders ${stepColor.hex}; ` +
            `deltaEOK ${fmt(delta)}. Pins are exact and must never move.`,
          metric: delta,
          threshold: 0.001,
        });
      }
    }
  }
  return diagnostics;
}

function lockDiagnostics(system: ColorSystem): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const checkHue = (
    family: FamilyName, expectedHue: number, source: string,
  ): void => {
    if (system.config.pins[`${family}-9`] !== undefined) return; // pin wins
    const solid = system.modes.light?.[family]?.[8];
    if (!solid || solid.oklch.c < 0.01) return; // hue powerless at low chroma
    const delta = Math.abs(angleDiff(expectedHue, solid.oklch.h));
    if (delta > 2) {
      diagnostics.push({
        id: `lock.hue.${family}`,
        severity: 'error',
        title: `Locked ${family} hue was not preserved`,
        detail:
          `${source} hue is ${fmt(expectedHue)}° but the light solid measures ` +
          `${fmt(solid.oklch.h)}° (delta ${fmt(delta)}°).`,
        metric: delta,
        threshold: 2,
      });
    }
  };
  for (const [family, seed] of Object.entries(system.config.familySeeds)) {
    const parsed = parseColor(seed);
    if (parsed && parsed.c >= 0.02) {
      checkHue(family as FamilyName, parsed.h, `familySeeds.${family}`);
    }
  }
  if (
    system.config.locks.seed &&
    system.config.familySeeds.primary === undefined &&
    system.meta.seedOklch.c >= 0.02
  ) {
    checkHue('primary', system.meta.seedOklch.h, 'Locked seed');
  }
  return diagnostics;
}

function collisionDiagnostics(system: ColorSystem): Diagnostic[] {
  return system.meta.collisions.map((collision) => ({
    id: `collision.${collision.brand}-${collision.semantic}`,
    severity: 'warning' as const,
    title: `${collision.brand} collides with the ${collision.semantic} meaning zone`,
    detail:
      `Hue distance ${fmt(collision.deltaH)}° and solid deltaEOK ${fmt(collision.deltaE)}: ` +
      'brand color can be misread as ' + collision.semantic + '. ' +
      'Semantic anchors are never moved; the fix shifts the brand family.',
    metric: collision.deltaE,
    threshold: 0.14,
    fix: respectLocks(system, collision.fix),
  }));
}

// ---------------------------------------------------------------------------
// Fix verification by rebuild
// ---------------------------------------------------------------------------

function mergePatch(
  config: ColorSystem['config'], patch: Partial<SystemConfig>,
): SystemConfig {
  return {
    ...config,
    ...patch,
    familySeeds: { ...config.familySeeds, ...(patch.familySeeds ?? {}) },
    pins: { ...config.pins, ...(patch.pins ?? {}) },
    locks: { ...config.locks, ...(patch.locks ?? {}) },
  };
}

/**
 * Every non-empty fix patch is applied and the system rebuilt +
 * revalidated before it is suggested. A patch that increases gate
 * failures, fails to clear its own diagnostic, or does not build is
 * withdrawn and replaced with an honest no-fix. Verified patches say so,
 * with the before/after failure count as evidence.
 */
function verifyFixes(
  system: ColorSystem,
  diagnostics: Diagnostic[],
  gates: { pass: number; warn: number; fail: number },
  opts: ValidateOptions,
): void {
  const cache = new Map<string, { fail: number; pairs: PairResult[]; collisions: string[] } | null>();
  for (const diagnostic of diagnostics) {
    const patch = diagnostic.fix?.patch;
    if (!diagnostic.fix || !patch || Object.keys(patch).length === 0) continue;
    const cacheKey = JSON.stringify(patch);
    let rebuilt = cache.get(cacheKey);
    if (rebuilt === undefined) {
      try {
        const nextSystem = buildSystem(mergePatch(system.config, patch));
        const next = validateSystem(nextSystem, { ...opts, verifyFixes: false });
        rebuilt = {
          fail: next.gates.fail,
          pairs: next.pairs,
          collisions: nextSystem.meta.collisions.map(
            (c) => `${c.brand}-${c.semantic}`),
        };
      } catch {
        rebuilt = null;
      }
      cache.set(cacheKey, rebuilt);
    }

    let verified = false;
    let reason = 'the patched config does not build';
    if (rebuilt) {
      if (rebuilt.fail > gates.fail) {
        reason = `rebuilding with it increases gate failures ${gates.fail} -> ${rebuilt.fail}`;
      } else if (diagnostic.id.startsWith('pair.')) {
        const mode = MODES.find((m) => diagnostic.id.endsWith(`.${m}`));
        const contractId = diagnostic.id.slice('pair.'.length, mode ? -(mode.length + 1) : undefined);
        const pair = rebuilt.pairs.find(
          (p) => p.contractId === contractId && p.mode === mode);
        verified = pair?.status === 'pass' && rebuilt.fail < gates.fail;
        if (!verified) {
          reason = pair?.status !== 'pass'
            ? 'rebuilding with it does not make this pair pass'
            : `rebuilding with it does not reduce gate failures (${gates.fail} -> ${rebuilt.fail})`;
        }
      } else if (diagnostic.id.startsWith('collision.')) {
        const pairKey = diagnostic.id.slice('collision.'.length);
        verified = !rebuilt.collisions.includes(pairKey);
        if (!verified) reason = 'rebuilding with it does not clear this collision';
      } else {
        verified = rebuilt.fail < gates.fail;
        if (!verified) {
          reason = `rebuilding with it does not reduce gate failures (${gates.fail} -> ${rebuilt.fail})`;
        }
      }
    }

    diagnostic.fix = verified && rebuilt
      ? {
          description:
            `${diagnostic.fix.description} ` +
            `(Verified by rebuild: gate failures ${gates.fail} -> ${rebuilt.fail}.)`,
          patch,
        }
      : {
          description:
            `No automatic fix verified: ${reason}, so no patch is suggested. ` +
            'Adjust the seed, familySeeds, energy or pins manually and re-validate.',
          patch: {},
        };
  }
}

// ---------------------------------------------------------------------------
// Main entry
// ---------------------------------------------------------------------------

export function validateSystem(
  system: ColorSystem, opts: ValidateOptions = {},
): ValidationResult {
  const contracts = opts.contracts ?? defaultContracts();
  const modes = opts.modes ?? [...MODES];
  const pairs: PairResult[] = [];
  const diagnostics: Diagnostic[] = [];
  const gates = { pass: 0, warn: 0, fail: 0 };

  for (const contract of contracts) {
    for (const mode of contract.modes) {
      if (!modes.includes(mode)) continue;
      const fg = resolveToken(system, mode, contract.foreground);
      const bg = resolveToken(system, mode, contract.background);
      if (!fg || !bg) {
        pairs.push({
          contractId: contract.id, mode,
          foreground: contract.foreground, background: contract.background,
          kind: contract.kind,
          ...(contract.state ? { state: contract.state } : {}),
          metric: 0, threshold: contract.minContrast, status: 'fail',
        });
        gates.fail++;
        diagnostics.push({
          id: `pair.missing.${contract.id}.${mode}`,
          severity: 'error',
          title: `Contract ${contract.id} cannot resolve in ${mode} mode`,
          detail: `Foreground ${contract.foreground} or background ${contract.background} is missing from the system.`,
          metric: 0,
          threshold: contract.minContrast,
        });
        continue;
      }
      const metric = contrastRatio(fg.hex, bg.hex);
      const status: PairStatus = metric >= contract.minContrast
        ? 'pass'
        : contract.kind === 'legibility'
          ? 'warn'
          : 'fail';
      pairs.push({
        contractId: contract.id, mode,
        foreground: contract.foreground, background: contract.background,
        kind: contract.kind,
        ...(contract.state ? { state: contract.state } : {}),
        metric, threshold: contract.minContrast, status,
      });
      gates[status]++;

      if (status !== 'pass') {
        diagnostics.push({
          id: `pair.${contract.id}.${mode}`,
          severity: status === 'fail' ? 'error' : 'warning',
          title: status === 'fail'
            ? `${contract.foreground} on ${contract.background} fails contrast in ${mode} mode`
            : `${contract.foreground} on ${contract.background} is hard to read in ${mode} mode (legibility only)`,
          detail:
            `Measured ${fmt(metric)}:1 on rendered hex (${fg.hex} on ${bg.hex}), ` +
            `threshold ${fmt(contract.minContrast)}:1 (${contract.kind}` +
            `${contract.state ? `, state ${contract.state}` : ''}).` +
            (contract.kind === 'legibility'
              ? ' Inactive components are exempt from WCAG contrast; this is a legibility warning, never a failure.'
              : ''),
          metric,
          threshold: contract.minContrast,
          fix: respectLocks(system, pairFix(system, contract, fg, bg.hex)),
        });
      }
    }
  }

  const extra: Diagnostic[] = [
    ...cvdDiagnostics(system, opts.cvdThreshold ?? DEFAULT_CVD_THRESHOLD),
    ...gamutDiagnostics(system),
    ...pinDiagnostics(system),
    ...lockDiagnostics(system),
    ...collisionDiagnostics(system),
  ];
  for (const diagnostic of extra) {
    if (diagnostic.severity === 'error') gates.fail++;
    else if (diagnostic.severity === 'warning') gates.warn++;
  }
  diagnostics.push(...extra);

  if (opts.verifyFixes !== false) verifyFixes(system, diagnostics, gates, opts);

  return { gates, pairs, diagnostics };
}
