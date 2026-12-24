# Packages — API summary

Working title "Color System Engine"; `@cse` is a placeholder scope and
all packages are `private: true` (0.1.0, unreleased, nothing published).
TypeScript strict, ESM, built with `tsc` to `dist/` (JS + `.d.ts`).
Architecture: `architecture.md`. Formulas/sources: `research-notes.md`.

Dependency order: `core` ← `solver` ← `validator`, `adapters` ← `cli`,
`studio`. One compute path: studio, CLI and tests call the same
solver + validator.

## @cse/core — exact color math (zero runtime dependencies)

Canonical model: OKLCH `{ l: 0..1, c: >=0, h: 0..360, alpha?: 0..1 }`.
Hex is an encoding; rendered hex is the CSS Color 4 gamut-mapped sRGB
value. No APCA, no HCT, no CMYK anywhere in core.

Types: `Oklch`, `Oklab`, `Rgb` (gamma 0..1), `LinearRgb`, `Xyz`,
`Lab`, `Lch`, `DisplayP3`, `LinearDisplayP3`, `Gamut`.

- Conversions: `oklchToOklab`/`oklabToOklch`,
  `linearSrgbToOklab`/`oklabToLinearSrgb`, `rgbToLinearSrgb`/
  `linearSrgbToRgb`, `gammaToLinear`/`linearToGamma` (+ `*Channel`),
  `hexToRgb`/`rgbToHex`, `hexToOklch`/`hexToOklab`, `rgbToOklch`/
  `rgbToOklab`, `oklchToLinearSrgb`/`linearSrgbToOklch`,
  `oklchToRgbRaw`/`oklabToRgbRaw` (unclamped), XYZ routes
  (`linearSrgbToXyz`, `xyzToLinearSrgb`, `linearDisplayP3ToXyz`,
  `xyzToLinearDisplayP3`, `oklchToXyz`, `xyzToOklch`, `oklabToXyz`,
  `xyzToOklab`), Bradford D65↔D50 (`xyzD65ToD50`, `xyzD50ToD65`),
  Lab/LCH D50 (`xyzToLab`, `labToXyz`, `xyzD50ToLab`, `labToXyzD50`,
  `labToLch`, `lchToLab`, `xyzToLch`, `lchToXyz`, `oklchToLab`,
  `labToOklch`, `oklchToLch`, `lchToOklch`), Display-P3
  (`oklchToDisplayP3`, `displayP3ToOklch`, `oklchToLinearDisplayP3`,
  `displayP3ToLinear`, `linearToDisplayP3`, `rgbToDisplayP3`,
  `displayP3ToRgbRaw`).
- Parsing/formatting: `parseColor(string): Oklch | null`,
  `formatOklch`, `formatHex`, `clamp01`, `normalizeHue`.
- Gamut: `inSrgb`, `inDisplayP3`, `gamutMapSrgb`, `gamutMapDisplayP3`
  (CSS Color 4 algorithm: hold L/H, reduce chroma, JND 0.02 clip
  acceptance — L/H can shift slightly, by spec design), `oklchToRgb`,
  `gamutMappedDisplayP3`, `oklchToHex`, `maxChroma(l, h, gamut?)`.
- Metrics: `deltaEOK`, `relativeLuminance`, `contrastRatio` (WCAG 2.2,
  exact, never rounded up), `bestOnColor` (black/white by measured
  ratio), `compositeOver` (alpha), `toRenderedRgb`.
- CVD: `simulateCvd(color, 'protan' | 'deutan' | 'tritan')` — Machado,
  Oliveira & Fernandes (2009) severity-1.0 matrices on linear sRGB, own
  implementation with citation; tritan output is approximate (the paper
  restrains that model) and must be labeled as such.
- Determinism: `mulberry32(seed)` (Tommy Ettinger; JS form by bryc,
  public domain/CC0 — not cryptographic, never for secrets),
  `hashSeed(string)` (FNV-1a).

## @cse/solver — seed(s) + constraints → solved system

Depends on core only.

```ts
type FamilyName = 'primary'|'secondary'|'accent'|'neutral'
                | 'success'|'warning'|'danger'|'info';
type Harmony = 'analogous'|'complementary'|'split'|'triadic'|'tetradic'|'mono';
type ModeKey = 'light'|'dark'|'light-high-contrast'|'dark-high-contrast';
type NeutralTemperature = 'cool'|'warm'|'brand';

interface SystemConfig {
  seed: string;                 // hex or oklch() string, primary seed
  familySeeds?: Partial<Record<FamilyName, string>>; // locked extra seeds, hue preserved
  harmony?: Harmony;            // default 'analogous'
  neutralTemperature?: NeutralTemperature;
  energy?: number;              // chroma budget multiplier, clamped 0.4..1.5
  gamut?: Gamut;                // authoring target for chroma caps/badges
  pins?: Record<string, string>; // "family-step" -> exact color, every mode, never overridden
  locks?: { seed?: boolean; harmony?: boolean; neutralTemperature?: boolean; energy?: boolean };
}

buildSystem(config): ColorSystem
// ColorSystem: { config: ResolvedConfig,
//   modes: Record<ModeKey, Record<FamilyName, StepColor[12]>>,
//   meta: { cusp, collisions, seedOklch } }
// StepColor: { step, role, oklch, hex, inSrgb, inDisplayP3, onHex? (steps 9-10) }

randomConfig(code?, locks?, current?): { config, code }  // deterministic; locked fields kept
encodeConfig(config): string   // "cse1." + base64url(versioned JSON) reproduce code
decodeConfig(code): SystemConfig

FAMILIES, MODES, STEP_ROLES, SEMANTIC_ANCHORS  // constants
```

Ramp rules: per-hue gamut cusp found by scanning `maxChroma` over
lightness; chroma bell normalized to that cusp. Lightness strictly
monotonic per mode (light descending, dark ascending) for pin-free
configs. Dark/high-contrast re-authored per hue. Contrast repair by
construction (steps 8/11/12 and on-solid adjusted in L only, hue held,
until declared contracts pass on rendered color). Pins exact, never
moved. Brand/semantic hue collisions produce a `Collision` record with
a smallest-change fix that never moves the semantic anchor.

## @cse/validator — declared-pair gates

Depends on core + solver. No numeric health score, by design.

```ts
defaultContracts(): PairContract[]
validateSystem(system, opts?): {
  gates: { pass: number; warn: number; fail: number };
  pairs: PairResult[];        // contractId, mode, foreground, background,
                              // kind, metric (WCAG 2.2 on rendered hex),
                              // threshold, status: 'pass'|'warn'|'fail'
  diagnostics: Diagnostic[];  // severity, title, detail, metric?, threshold?,
                              // fix?: { description, patch: Partial<SystemConfig> }
}
```

Contracts are generated from step roles, not a cross-product: step 11
on steps 1–2, step 12 on steps 1–5, step 8 border on steps 1–2
(non-text), on-solid on steps 9–10, neutral 11/12 on every family
step 3, per family. Normal modes are WCAG AA (text/on-solid 4.5,
non-text 3.0); high-contrast modes are AAA-grade (text 7.0, non-text
and large-text on-solid 4.5). Disabled (neutral 8 on neutral 3) is a
legibility contract: below threshold is a warning, never a failure
(WCAG inactive-component exemption). Also reported: CVD confusion
between semantic solids, gamut-badge honesty, collisions, pin/lock
invariance. Fix patches are verified by rebuild (`verifyFixes` opt,
default on); a patch that increases gate failures is withdrawn.
`opts` can override contracts/modes/CVD threshold. The contrast
guarantee covers declared pairs only.

## @cse/adapters — exporters + diff

Depends on core + solver.

```ts
interface ExportFile { filename: string; content: string; mime: string }
interface Adapter { id: string; label: string; honesty: string;
                    export(system): ExportFile[] }
adapters: Adapter[]  // css, tailwind, mui, dtcg, json, dataviz, material,
                     // fluent, primer, atlassian, apple, compose, figma
// each also exported by name: cssAdapter, muiAdapter, ...
diffSystems(a, b): { changed: TokenChange[]; summary: string }
FAMILIES, MODES
```

Every adapter's `honesty` string states native format vs naming/mapping
onto another system's vocabulary (Material/Fluent/Primer/Atlassian/
Apple are mappings of solved roles — no fake HCT, no claimed native
generation). MUI is hex `colors.json` only (light + dark, no
`nativeColor`). DTCG emits structured color objects
(`{colorSpace, components, alpha, hex}`), curly-brace alias references,
per-mode primitive files, a semantic alias file, and a 2025.10 resolver.
Figma output is variables-shaped JSON with a loss report; the official
Figma import path is the DTCG adapter.

## @cse/cli — `cse build` / `cse check`

Depends on all packages. Bin: `cse` (`dist/main.js`); programmatic
`run(argv, io?)` returns the exit code.

```bash
cse check --seed <color> [--config file.json] [--json] [--fail-on-warn]
cse build --seed <color> [--config file.json] --out <dir> [--adapter id,id] [--force] [--fail-on-warn]
```

Exit codes: **0** gates pass (warnings allowed unless
`--fail-on-warn`), **1** gate fail, **2** usage/IO error (bad seed,
unreadable/invalid config incl. unknown keys, unknown/empty adapter,
unknown flag). Duplicate adapter ids are deduped. `build` writes
nothing on gate fail unless `--force` (exit code still 1). `--seed`
overrides `seed` in the config file.

## @cse/studio — web app

Vite + React, English UI, sections Create / See / Health / Understand /
Export. State is `SystemConfig` + undo/redo; system and validation are
memoized from config through the same engine as the CLI. The page wears
the generated tokens via CSS custom properties. Forced-colors and
reduced-motion media are respected.

```bash
npm run studio   # from repo root: Vite dev server
```

## Tests (repo root)

- `packages/*/src/*.test.ts` — package unit/golden tests.
- `tests/property.test.ts` — 1,000 deterministic random seeds per run
  (10,000 nightly via `CSE_PROPERTY_SEEDS=10000`): monotonic L, zero
  gate fails, gamut-badge truth, round-trips, lock/pin invariance.
- `tests/integration.test.ts` — export round-trips (DTCG aliases
  resolve, MUI shape, CSS coverage, diff), broken-pin gate-fail proof
  (before/broken/after), CLI dist exit codes 0/1/2. Requires
  `npm run build:packages` first; fails with that instruction instead of
  skipping.
