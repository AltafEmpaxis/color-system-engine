# Architecture — Color System Engine (working title)

Owner: Architecture (coordinator). Spec: ../BLUEPRINT.md. Research: research-notes.md
(formulas/constants come from there; no code invents constants).

## Monorepo

npm workspaces (node 24, npm 10 on build machine; pnpm not available).
TypeScript strict everywhere. Packages build with `tsc` to `dist/` (ESM + .d.ts).
Root scripts: build (packages in dependency order, then studio), typecheck,
test (vitest), lint (tsc --noEmit + no-placeholder grep gate in CI script).

```
packages/core       @cse/core       zero runtime dependencies
packages/solver     @cse/solver     depends: core
packages/validator  @cse/validator  depends: core, solver
packages/adapters   @cse/adapters   depends: core, solver
packages/cli        @cse/cli        depends: core, solver, validator, adapters
apps/studio         @cse/studio     Vite + React, depends: all packages
tests/              property + integration tests (vitest, root)
docs/               research-notes.md, architecture.md, per-package docs
```

Package scope `@cse` is a placeholder working scope, not a claimed name
(name availability is Phase 0-end work per blueprint section 8).

## Canonical model

OKLCH `{ l: 0..1, c: >=0, h: 0..360, alpha?: 0..1 }` is the only authoring model.
Hex is an encoding. Every rendered hex is the CSS Color 4 gamut-mapped sRGB value
(hold L/H, reduce C); badges state sRGB / Display-P3-only / outside-P3 truthfully.

## core API (exact math, golden-vector tested)

Types: `Oklch, Oklab, Rgb (gamma 0..1), LinearRgb, Xyz, Lab, Lch, DisplayP3`.
Conversions: oklch<->oklab, oklab<->linearSrgb, linear<->gamma sRGB,
hex<->rgb, hex->oklch, oklch->hex (gamut-mapped), oklch<->xyz (D65),
xyz<->lab/lch (D50 via Bradford), oklch<->displayP3, parseColor(string),
formatOklch/formatHex. Gamut: inSrgb, inDisplayP3, gamutMapSrgb,
gamutMapDisplayP3, maxChroma(l,h,gamut). Metrics: deltaEOK, relativeLuminance,
contrastRatio (WCAG 2.2), bestOnColor (black/white by measured ratio),
compositeOver (alpha). CVD: simulateCvd(color, 'protan'|'deutan'|'tritan').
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
          collisions: Collision[]; seedOklch: Oklch };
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
  Pins are never moved; if a pin breaks a contract, validator reports it.
- Semantic anchors reserved (danger/warning/success/info hue zones); brand
  families colliding with a semantic family produce a collision record +
  smallest-change fix (chroma reduction or hue shift of the brand family,
  never moving the semantic anchor, never overriding locks/pins).

## validator API — declared pair graph

```ts
interface PairContract { id:string; foreground:string; background:string;
  // token refs "family.step" or "on.family.step"; resolved per mode
  minContrast:number; kind:'text'|'large-text'|'non-text'|'legibility';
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

Default contracts (per family): step11 on steps 1,2; step12 on steps 1..5;
step8 border on steps 1,2 (non-text); on-solid on steps 9,10; neutral
step11/12 additionally on every family step 3 (soft tint surface text).
Normal modes are WCAG AA (text/on-solid 4.5, non-text 3.0); high-contrast
modes are AAA-grade (text 7.0, non-text and large-text on-solid 4.5 — a
mid-lightness solid cannot reach 7:1 against any label). Disabled token
(neutral step8 text on step3) is a legibility contract: below threshold =
warning only, never fail (WCAG inactive exemption). 208 contracts, 416
pairs. No numeric health score anywhere. Fix patches are verified by
rebuild before being suggested; unverified patches are withdrawn.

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
MUI adapter: HEX colors.json only, light+dark, no nativeColor.
DTCG: structured color objects + alias references + resolver file.

## cli

`cse build --seed <color> [--config file.json] --out <dir> [--adapter id,...] [--force] [--fail-on-warn]`
`cse check --seed <color> [--config file.json] [--json] [--fail-on-warn]`
Exit codes: 0 gates pass (warnings allowed unless --fail-on-warn), 1 gate
fail, 2 usage/IO error. build writes nothing on gate fail unless --force.

## studio

Vite + React, English UI. Sections: Create / See / Health / Understand / Export.
State = SystemConfig + undo/redo history; system + validation memoized from
config (single compute path, same engine as CLI). Page wears generated tokens
via CSS custom properties. Design rulebook IDs cited in code comments where a
rule binds (D-02 target size, D-09 focus visible, D-16 accessibility floor,
D-21 measured contrast pairs, D-22 OKLCH tokens, D-24 dark re-authored,
D-32 one signal per state, D-48 one primary action per view).
Forced-colors + reduced-motion media respected; every control works or is absent.
