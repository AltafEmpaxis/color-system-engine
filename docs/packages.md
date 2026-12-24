# Packages — API summary

Working title "Color System Engine"; one package, `private: true`
(0.1.0, unreleased, nothing published), zero runtime dependencies.
TypeScript strict, ESM; `lib/` builds with `tsc` to `dist/` (JS + `.d.ts`)
and ships via subpath exports (`color-system-engine/core` etc.; the main
entry `color-system-engine` is the solver + types).
Architecture: `architecture.md`. Formulas/sources: `research-notes.md`.

Dependency order: `core` ← `solver` ← `validator`, `adapters` ← `cli`,
`studio`. One compute path: studio, CLI and tests call the same
solver + validator.

## color-system-engine/core (`lib/core/`) — exact color math (zero runtime dependencies)

Canonical model: OKLCH `{ l: 0..1, c: >=0, h: 0..360 | null, alpha?: 0..1 }`
(`h: null` = CSS powerless/missing hue below chroma 4e-6,
`OKLCH_POWERLESS_C` — documented deviation from the report's ~0.02;
see architecture.md).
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
  `xyzToOklab`), Bradford D65↔D50 (`xyzD65ToD50`, `xyzD50ToD65`; spec
  matrices verbatim, measured round-trip ~1.6e-7),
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
  `gamutMappedDisplayP3`, `oklchToHex`, `maxChroma(l, h, gamut?)`
  (analytic cubic-root boundary, outermost in-gamut interval — correct
  on the non-monotonic blue ray where pure blue c 0.313214 is in gamut
  but c 0.28 is out; binary search under-reported by ~15%).
- Metrics: `deltaEOK`, `relativeLuminance`, `contrastRatio` (WCAG 2.2,
  exact, never rounded up), `bestOnColor` (black/white by measured
  ratio), `compositeOver` (alpha source-over in gamma-encoded sRGB,
  matching browsers; Porter–Duff itself is space-neutral),
  `toRenderedRgb`.
- Data-viz: `categoricalPalette({count, mode, seedHue?})` — measured
  separation (authored + CVD-simulated) and background contrast with
  `passes` flags; failure is reported, never hidden.
- CVD: `simulateCvd(color, 'protan' | 'deutan' | 'tritan')` — Machado,
  Oliveira & Fernandes (2009) severity-1.0 matrices on linear sRGB, own
  implementation with citation; tritan output is approximate (the paper
  restrains that model) and must be labeled as such.
- Determinism: `mulberry32(seed)` (Tommy Ettinger; JS form by bryc,
  public domain/CC0 — not cryptographic, never for secrets),
  `hashSeed(string)` (FNV-1a).

## color-system-engine/solver (`lib/solver/`) — seed(s) + constraints → solved system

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
//   meta: { cusp, collisions, seedOklch, categorical: {light, dark} } }
// StepColor: { step, role, oklch, hex, inSrgb, inDisplayP3, onHex? (steps 9-10) }

randomConfig(code?, locks?, current?): { config, code }  // deterministic; locked fields kept
encodeConfig(config): string   // "cse1." + base64url(versioned JSON) reproduce code
decodeConfig(code): SystemConfig

FAMILIES, MODES, STEP_ROLES, SEMANTIC_ANCHORS,  // constants
TEXT_TARGET_BANDS, SEMANTIC_SOLID_LIGHTNESS, validateSystemConfig
```

Ramp rules: per-hue gamut cusp found by scanning `maxChroma` over
lightness; chroma bell normalized to that cusp. Lightness strictly
monotonic per mode (light descending, dark ascending) for pin-free
configs; adjacent steps differ by >= ~0.02 deltaEOK on rendered hex.
Dark/high-contrast re-authored per hue. Contrast repair by
construction (steps 8/11/12 and on-solid adjusted in L only, hue held,
until declared contracts pass on rendered color); text steps are
solved into `TEXT_TARGET_BANDS`, validator warns outside. Semantic
solids sit on the `SEMANTIC_SOLID_LIGHTNESS` ladder (light: warning
0.72, success 0.58, danger 0.48, info 0.46; warning–success gap 0.14)
so meaning survives CVD hue collapse. Pins exact, never moved.
Semantic anchors are reserved zones a nearby chromatic seed may nudge
by at most ±5° (proximity-weighted; achromatic seed never nudges).
Brand/semantic hue collisions produce a `Collision` record with a
smallest-change fix.

## color-system-engine/validator (`lib/validator/`) — declared-pair gates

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

Contracts are generated from step roles, not a cross-product:
**260 contracts, 520 pair results**. Per family: step 11 on steps 1–3
(own tint surface included), step 12 on steps 1–5, step 8 border on
steps 1–2 (non-text), on-solid on steps 9–10, decorative step 6/7
advisory floors (1.25/1.65, warning only), neutral 11/12 on every
family step 3. Per mode group also: focus ring (primary 8 on neutral
1/2 and primary 3) and named placeholder contracts (neutral 11 on
neutral 1/3; not WCAG-exempt). Contract kinds: `text`, `large-text`,
`non-text` (gates), `legibility` (disabled), `advisory` (decorative
borders) — the last two warn, never fail. Normal modes are WCAG AA
(text/on-solid 4.5, non-text 3.0); high-contrast modes are AAA-grade
(text 7.0, non-text 4.5, on-solid as large text 4.5 — a mid-lightness
solid cannot reach 7:1 against any label). Disabled (neutral 8 on
neutral 3) is a legibility contract: below threshold is a warning,
never a failure (WCAG inactive-component exemption). Also reported:
text-band, CVD confusion between semantic solids, gamut-badge honesty,
collisions, pin/lock invariance. Fix patches are verified by rebuild
(`verifyFixes` opt, default on); a patch that increases gate failures
is withdrawn. `opts` can override contracts/modes/CVD threshold. The
contrast guarantee covers declared pairs only.

## color-system-engine/adapters (`lib/adapters/`) — exporters + diff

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
`nativeColor`) including MUI's official alpha action/text/divider
values as `rgba()`. CSS/Tailwind/DTCG share the canonical semantic
token list (`background` = neutral-1, `surface` = neutral-2, …);
Tailwind emits `@custom-variant dark` bound to `data-theme`. Dataviz
exports categorical series (default 7, marks >= 3:1 on background,
`passes` surfaced); sequential/diverging are explicitly not provided.
DTCG emits structured color objects
(`{colorSpace, components, alpha, hex}`), curly-brace alias references,
per-mode primitive files, a semantic alias file, and a 2025.10 resolver.
Figma output is variables-shaped JSON with a loss report; the official
Figma import path is the DTCG adapter.

## CLI (`lib/cli/`) — `cse build` / `cse check`

Depends on all engine modules. Bin: `cse` (`dist/cli/main.js`); programmatic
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

## Studio (`src/`) — web app

Vite + React, English UI, sections Create / See / Health / Understand /
Export. State is `SystemConfig` + undo/redo; system and validation are
memoized from config through the same engine as the CLI. The page wears
the generated tokens via CSS custom properties. Forced-colors and
reduced-motion media are respected.

```bash
npm run dev      # from repo root: Vite dev server
```

## Tests (repo root)

- `lib/**/*.test.ts` — engine unit/golden tests (next to the code).
- `tests/property.test.ts` — 1,000 deterministic random seeds per run
  (10,000 nightly via `CSE_PROPERTY_SEEDS=10000`): monotonic L, zero
  gate fails, gamut-badge truth, round-trips, lock/pin invariance.
- `tests/integration.test.ts` — export round-trips (DTCG aliases
  resolve, MUI shape, CSS coverage, diff), broken-pin gate-fail proof
  (before/broken/after), CLI dist exit codes 0/1/2. Requires
  `npm run build:lib` first; fails with that instruction instead of
  skipping.
- `tests/structure.test.ts` — single-package boundary guard (lib imports
  no React/bare packages/studio; node: only in `lib/cli/`).
- `tests/premium.test.ts` — premium-round behavior tests.
- Test totals change as tests land; `npm test` prints the current
  count (9 test files at the 2026-12-24 fix round).
