# Architecture — Color System Engine (working title)

Owner: Architecture (coordinator). Spec: ../BLUEPRINT.md (proposal;
where it conflicts with the final research report, the report wins).
Research: research-notes.md (formulas/constants come from there; no code
invents constants), color-science-spec.md, and
color-research-final-report.md (2026-12-24 complete research; §13 is the
source list, §12 the contradictions/UNKNOWN log). Claims below cite
those files instead of repeating URLs.

## Structure — single package, `lib/` + `src/`

One `package.json`, no workspaces (node 24, npm 10 on build machine).
`src/` is the website, `lib/` is the library that will go to npm,
`npm run dev` runs the website. TypeScript strict everywhere. The library
builds with `tsc -p tsconfig.lib.json` to `dist/` (ESM + .d.ts); the studio
builds with Vite to `dist-studio/`. Scripts: `dev` (vite), `build` (studio),
`build:lib` (tsc), `test` (vitest), `lint` (tsc --noEmit + honesty/boundary
grep gate), `cli` (node dist/cli/main.js).

```
lib/                publishable engine, zero runtime dependencies
  index.ts          main entry (solver + types)      exports "."
  core/             exact color math                 exports "./core"
  solver/           seed(s) -> solved system         exports "./solver"
  validator/        declared-pair gates              exports "./validator"
  adapters/         exporters + diff                 exports "./adapters"
  cli/              cse build / cse check            bin "cse"
src/                Vite + React studio on the same engine
tests/              property + integration + structure tests (vitest)
docs/               architecture.md, packages.md, research-notes.md,
                    color-science-spec.md, color-research-final-report.md,
                    color-research-audit.md, research-premium.md
```

Internal dependency order: core <- solver <- validator, adapters <- cli;
studio depends on all four public subpaths. `dependencies` is empty (React
and Vite are devDependencies, studio-only), `sideEffects: false`, and
`files: ["dist"]` so an npm tarball ships the compiled library + CLI bin
only. Boundary, enforced by `tests/structure.test.ts` and
`scripts/lint-gate.mjs`: `lib/` imports no React, no bare packages and no
studio code (`node:` builtins only in `lib/cli/`); the studio and tests
reach the engine only through the public package name
(`color-system-engine/<subpath>`, aliased to `lib/` source in Vite/vitest),
never relative paths into `lib/` internals.

The package name is a working title, not a claimed name (availability is
Phase 0-end work per blueprint section 8); the package stays
`private: true` until the publish round.

## Canonical model

OKLCH `{ l: 0..1, c: >=0, h: 0..360 | null, alpha?: 0..1 }` is the only
authoring model. `h: null` is the CSS powerless/missing hue of an
achromatic color (serialized `none`, never 0/NaN); the null threshold
is chroma < 4e-6 (`OKLCH_POWERLESS_C`), a documented deviation from the
report's ~0.02 discussion — nulling at 0.02 would erase real neutral
tint direction (ramps use c 0.005–0.025) and break round-trips by up to
a full JND.
Hex is an encoding. Every rendered hex is the CSS Color 4 gamut-mapped sRGB value
(hold L/H, reduce C); badges state sRGB / Display-P3-only / outside-P3 truthfully.

## core API (exact math, golden-vector tested)

Types: `Oklch, Oklab, Rgb (gamma 0..1), LinearRgb, Xyz, Lab, Lch, DisplayP3`.
Conversions: oklch<->oklab, oklab<->linearSrgb, linear<->gamma sRGB,
hex<->rgb, hex->oklch, oklch->hex (gamut-mapped), oklch<->xyz (D65),
xyz<->lab/lch (D50 via Bradford; spec matrices verbatim, measured
round-trip error ~1.6e-7, not ~1e-4 as an earlier note claimed — see
research-notes §1.5), oklch<->displayP3, parseColor(string),
formatOklch/formatHex. Gamut: inSrgb, inDisplayP3, gamutMapSrgb,
gamutMapDisplayP3, maxChroma(l,h,gamut) — analytic, not binary search:
at fixed l/h each linear channel is a cubic in chroma, so the boundary
is the roots of channel(c)=0/1 and maxChroma returns the outermost
in-gamut interval end. This matters near blue, where the chroma ray
leaves sRGB and re-enters (pure blue c 0.313214 at l 0.452014 /
h 264.052 is in gamut, c 0.28 on the same ray is out); binary search
stopped at the first exit and under-reported by ~15%. A rounded-ray
razor-edge correction keeps the result consistent with inSrgb at the
boundary. Also categoricalPalette (default export count 7 at the
adapter layer; separation/background `passes` measured, never assumed). Metrics: deltaEOK, relativeLuminance,
contrastRatio (WCAG 2.2), bestOnColor (black/white by measured ratio),
compositeOver (alpha, source-over in gamma-encoded sRGB, matching
browser compositing; Porter–Duff is space-neutral, so the space is a
documented choice, not a correctness claim — see spec §4.5). CVD: simulateCvd(color, 'protan'|'deutan'|'tritan').
Determinism: mulberry32(seed), hashSeed(string).

No APCA anywhere in core. No HCT in core. No CMYK claims.

## solver API

```ts
type FamilyName = 'primary'|'secondary'|'accent'|'neutral'|
                  'success'|'warning'|'danger'|'info';
type Harmony = 'analogous'|'complementary'|'split'|'triadic'|'tetradic'|'mono';
type ModeKey = 'light'|'dark'|'light-high-contrast'|'dark-high-contrast';
interface SystemConfig {
  seed: string;                       // hex or oklch() string, primary seed
  familySeeds?: Partial<Record<FamilyName,string>>; // locked extra brand seeds
  harmony?: Harmony;                  // default analogous
  neutralTemperature?: 'cool'|'warm'|'brand';
  energy?: number;                    // chroma budget multiplier 0.4..1.5
  gamut?: 'srgb'|'display-p3';        // authoring target for badges/fixes
  pins?: Record<string,string>;       // "family-step" -> exact color, never overridden
  locks?: { seed?: boolean; harmony?: boolean; neutralTemperature?: boolean; energy?: boolean };
}
interface StepColor { step:number; role:string; oklch:Oklch; hex:string;
                      inSrgb:boolean; inDisplayP3:boolean; onHex?:string }
interface ColorSystem {
  config: Required-ish resolved config echo;
  modes: Record<ModeKey, Record<FamilyName, StepColor[]>>; // 12 steps each
  meta: { cusp: Record<FamilyName,{l:number;c:number;h:number}>;
          collisions: Collision[]; seedOklch: Oklch;
          categorical: { light: CategoricalPalette; dark: CategoricalPalette } };
}
buildSystem(config): ColorSystem
randomConfig(code: string, locks, current): { config, code }  // mulberry32, deterministic
encodeConfig/decodeConfig: reproduce code (base64url JSON, versioned)
```

Ramp rules:
- Per-hue gamut cusp: scan L for max in-sRGB chroma at family hue; chroma bell
  normalized to cusp (peak near solid step, tapered at extremes), so yellow
  peaks light and blue peaks dark. No single fixed curve copied across hues.
- Lightness ladder per mode; dark is re-authored (per-hue remap: solid L raised
  toward cusp, chroma scaled by cusp ratio, surfaces near-black tinted, text
  not pure white), high-contrast pushes text/border steps further apart.
- Contrast repair by construction: text steps 11/12, border step 8 and on-solid
  are adjusted (L only, hue held) until declared contracts (below) pass.
  Text steps are solved into target bands (TEXT_TARGET_BANDS, e.g. light
  step11 5.0–6.5 / step12 10.5–13 on step 1; disjoint so 12 always reads
  stronger than 11; validator warns outside the band). Adjacent
  ladder/bell steps differ by >= ~0.02 deltaEOK on rendered hex.
  Pins are never moved; if a pin breaks a contract, validator reports it.
- Semantic solids sit on a lightness ladder (SEMANTIC_SOLID_LIGHTNESS;
  light: warning 0.72, success 0.58, danger 0.48, info 0.46 — the
  warning–success gap is 0.14, wider than other confusable pairs,
  because protan simulation compresses that lightness difference) so
  meaning survives CVD hue collapse; heuristic numbers, property-tested
  against the 0.07 simulated-deltaEOK floor.
- Semantic anchors reserved (danger 27 / warning 80 / success 150 /
  info 217); a nearby chromatic seed may nudge an anchor by at most
  ±5° toward itself (proximity-weighted; achromatic seed never nudges).
  Brand families colliding with a semantic family produce a collision
  record + smallest-change fix (chroma reduction or hue shift of the
  brand family, never overriding locks/pins).

## validator API — declared pair graph

```ts
interface PairContract { id:string; foreground:string; background:string;
  // token refs "family.step" or "on.family.step"; resolved per mode
  minContrast:number; kind:'text'|'large-text'|'non-text'|'legibility'|'advisory';
  modes: ModeKey[]; state?: string }
defaultContracts(): PairContract[]   // generated from role jobs, not cross-product
validateSystem(system, opts?): {
  gates: { pass:number; warn:number; fail:number };
  pairs: PairResult[];               // metric vs threshold per declared pair
  diagnostics: Diagnostic[];         // severity, metric, threshold, fix patch
}
interface Diagnostic { id:string; severity:'error'|'warning'|'info';
  title:string; detail:string; metric?:number; threshold?:number;
  fix?: { description:string; patch: Partial<SystemConfig> } }
```

Default contracts (per family): step11 on steps 1,2,3 (own tint surface
included); step12 on steps 1..5; step8 border on steps 1,2 (non-text);
on-solid on steps 9,10; decorative step6/7 on step1 (advisory floors
1.25/1.65, warning only — interactive boundaries use step 8); neutral
step11/12 additionally on every family step 3 (soft tint surface text).
Plus, per mode group: focus ring (primary step8 on neutral 1, neutral 2,
primary 3; non-text gate) and placeholder text (neutral 11 on neutral 1
and neutral 3, named contracts; placeholder is not WCAG-exempt).
Normal modes are WCAG AA (text/on-solid 4.5, non-text 3.0); high-contrast
modes are AAA-grade (text 7.0, non-text 4.5, on-solid gated as large
text at 4.5 — a mid-lightness solid cannot reach 7:1 against any label,
so HC does not claim 7:1 on-solid). Disabled token (neutral step8 text
on step3) is a legibility contract: below threshold = warning only,
never fail (WCAG inactive exemption). **260 contracts, 520 pair
results** (130 per mode group after dedup × 2 groups, each checked in
its 2 modes). No numeric health score anywhere. Fix patches are
verified by rebuild before being suggested; unverified patches are
withdrawn. Text-band, CVD-confusion and collision diagnostics are
warnings.

Also: CVD confusion (semantic solids pairwise simulated deltaEOK), gamut
honesty (badge vs rendered hex round-trip), collision diagnostics, pin/lock
invariance (pins present exactly; locked family seed hue preserved).

## adapters API

```ts
interface ExportFile { filename:string; content:string; mime:string }
interface Adapter { id:string; label:string; honesty:string;
  export(system): ExportFile[] }
adapters: Adapter[]  // css, tailwind, mui, dtcg (+resolver), json, dataviz,
                     // material, fluent, primer, atlassian, apple, compose, figma
diffSystems(a,b): { changed: TokenChange[]; summary:string }
```

Every adapter labels itself: native format generation vs naming/mapping onto
another system's vocabulary (Material/Fluent/Primer/Atlassian/Apple are
mappings of our solved roles; no fake HCT, no claimed native generation).
MUI adapter: HEX colors.json only, light+dark, no nativeColor; includes
MUI's official alpha action/text/divider values as rgba().
CSS/Tailwind/DTCG share one canonical semantic token list
(background = neutral-1, surface = neutral-2, surface-subtle = neutral-2,
surface-hover/active/strong = neutral-3/4/5, …). Tailwind emits
`@custom-variant dark` bound to the `data-theme` switch. Dataviz:
categorical default 7 series, every mark >= 3:1 on its background,
separation + background `passes` flags surfaced in JSON and CSS
comments; sequential/diverging are explicitly not provided (no exact
ladder in the report — not invented).
DTCG: structured color objects + alias references + resolver file.

## cli

`cse build --seed <color> [--config file.json] --out <dir> [--adapter id,...] [--force] [--fail-on-warn]`
`cse check --seed <color> [--config file.json] [--json] [--fail-on-warn]`
Exit codes: 0 gates pass (warnings allowed unless --fail-on-warn), 1 gate
fail, 2 usage/IO error. build writes nothing on gate fail unless --force.

## studio

Vite + React, English UI. Sections: Create / See / Health / Understand / Export.
State = SystemConfig + undo/redo history; system + validation memoized from
config (single compute path, same engine as CLI). Build + validate
measured ~18.5 ms per slider step in the 2026-12-24 fix round (down
from ~54 ms; machine-dependent). Page wears generated tokens
via CSS custom properties. Design rulebook IDs cited in code comments where a
rule binds (D-02 target size, D-09 focus visible, D-16 accessibility floor,
D-21 measured contrast pairs, D-22 OKLCH tokens, D-24 dark re-authored,
D-32 one signal per state, D-48 one primary action per view).
Forced-colors + reduced-motion media respected; every control works or is absent.
