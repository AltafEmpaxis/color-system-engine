# Color System Engine — Global Project Blueprint

Status: Research + architecture proposal, 2026-12-24, revised same day after verifying
a second AI's review (5 corrections adopted, see git-less note in section 8).
**Superseded in part (same day):** the complete research round
(`docs/color-research-final-report.md`, sources in its §13,
contradictions/UNKNOWN in §12) and the implementation round that
followed it override this blueprint wherever they conflict — notably
structure (single package `lib/` + `src/`, not separate packages),
contract counts (260 contracts / 520 pair results), semantic anchors
(reserved zones, ±5° proximity nudge — not frozen), HC gating (AAA
text/non-text, on-solid large-text 4.5), and categorical data-viz
(shipped, default 7; sequential/diverging not provided). This file is
kept as the proposal record; current truth lives in README +
docs/architecture.md + docs/packages.md. Founder decision pending on
name timing and license (scope A was chosen and built).
Source input: Altaf's "Color System Studio" artifact (one seed -> 8 families x 12 steps,
health/fixes, color units, geometry, MUI colors.json-first export).

## 1. Honest verdict

Apple, Microsoft, Meta, GitHub and Atlassian will not adopt a new palette generator
just because it is good. Each already runs its own system (Apple semantic dynamic
colors, Fluent 2 alias tokens, Primer functional tokens, Atlassian token grammar,
Material 3 HCT roles). A tool earns global use only if it is:

1. An open, framework-agnostic engine (library + CLI), not only a web page.
2. Compatible with those systems through adapters, instead of replacing them.
3. Built on open standards: CSS Color 4 (Candidate Recommendation, not a finished
   Recommendation), WCAG 2.2, DTCG 2025.10 tokens + resolver. CSS Color 5 is still a
   Working Draft: its features are progressive enhancement, never a core claim.
4. Provably correct: exact formulas, published test vectors, property-based tests
   over thousands of random seeds, no labeled approximations in the core.
5. Governed like infrastructure: semver, changelog, deprecation policy, RFCs,
   permissive license (MIT/Apache-2.0), docs and migration guides.

So the project is not "a better palette page". It is:

**Seed(s) + constraints -> solved color system -> verified token graph -> adapters
for every major platform/library -> studio UI on top of the same engine.**

## 2. What the current artifact already gets right (keep)

- One canonical OKLCH model; hex treated as storage/encoding, not thinking space.
- 12-step role scales (1-2 bg, 3-5 component, 6-8 border, 9-10 solid, 11-12 text).
- Semantic hues anchored and reserved; brand kept clear of meanings.
- Health diagnostics with metric vs threshold and smallest-change fixes; locks respected.
- Gamut honesty: sRGB / Display-P3 / out-of-gamut badges, chroma-reduction mapping.
- CVD simulation, WCAG + APCA shown together, color never the only signal.
- Live product preview rethemed by the generated roles (Albers: color is relative).
- Deterministic seeded randomize with reproduce code; undo/redo; locks/pins.
- Exports: MUI colors.json, CSS variables, Tailwind v4, DTCG, semantic tokens, JSON.
- Research section: 10 laws, history, big-system comparison, decision framework.

## 3. Gaps that block "global / enterprise" level (fix in new project)

### Logic / color science
1. Fixed lightness curve and fixed chroma bell for every hue. Real gamut cusps differ
   per hue (yellow peaks light, blue peaks dark); hue also shifts with lightness/chroma
   (Abney / Bezold-Bruecke effects). Ramp must be hue-aware, not one curve copied 8 times.
2. Approximations labeled in UI (HCT*, simplified APCA, naive CMYK). Core must use exact
   implementations with test vectors. APCA is NOT part of WCAG 2.2, WCAG 3 has not chosen
   a contrast algorithm, and the APCA license restricts use to web content: WCAG 2.2 ratio
   is the core legal gate, APCA lives in a separate optional advisory package with its
   license note, and no health/gate result may depend on APCA. Never claim "WCAG 3
   compliant". HCT is an optional module (Material Color Utilities is Apache-2.0, CAM16
   based): adapter dependency or attributed port, never inside the zero-dependency core;
   canonical model stays OKLCH. ICC-based print path or drop CMYK claims.
3. Contrast checked on a few pairs only. Enterprise needs a declared pair graph, not
   every-thing-times-every-thing: each role contract declares which backgrounds, states
   and modes it must satisfy and at what contrast; the validator matrix is generated
   from those contracts only. Guarantee applies to declared pairs. Disabled/inactive
   components are exempt from WCAG contrast requirements, so they are reported as
   legibility warnings, never counted as failures.
4. One seed only. Real brands have multiple locked colors (logo, partner, product lines).
   Input = seed set + constraints; engine solves, reports conflicts, offers Pareto fixes.
5. Health score 94/100 is an unexplained weighting and reads as marketing. Enterprise
   output is gates: pass / warn / fail with severity counts. A numeric score may return
   only after its formula and weights are published in docs first, UI second.
6. Fixed dark-mode recipe (desaturate ~18%). Needs per-hue remap, elevation surfaces,
   OLED/ambient variants, and increased-contrast variants (Apple requires light/dark x
   increased contrast; Primer ships high-contrast + colorblind + tritanopia themes).
7. Mood presets and harmony claims are heuristics. Label confidence: law / measured /
   heuristic, each with a citation. No folklore presented as science.
8. Missing color domains big systems ship: data-visualization categorical/sequential/
   diverging palettes, syntax highlighting, gradients, image overlays/scrims, alpha
   state layers on unknown backgrounds, shadow/elevation tint, map colors. These are
   plugin "packs" after Phase 4, never v1 scope, or core proof never finishes.

### Tokens / interoperability
9. MUI-first is too narrow for global use. Core must be library-agnostic; MUI is one
   adapter (hex colors.json, respecting Altaf's decision: no nativeColor until a real
   display-p3 / external CSS-variable need).
10. DTCG export must be exact 2025.10: structured color objects
    {colorSpace, components, alpha, hex fallback}, alias references (not duplicated
    values), resolver file for modes (light/dark/high-contrast/brand/density).
11. Adapters needed for adoption: CSS variables, Tailwind v4 @theme, MUI, Material 3
    roles, Fluent 2 alias names, Primer functional names, Atlassian grammar
    (color.property.role.emphasis.state), Apple semantic mapping (SwiftUI/UIKit color
    sets with light/dark/increased-contrast), Android Compose, Figma variables,
    Style Dictionary / Terrazzo pipeline.
12. Token governance: versioning, deprecation ($deprecated), rename = breaking change,
    diff report between system versions ("what changed and which pairs broke").

### Product / engineering
13. Engine first, UI second: zero-dependency TS core, solver, validator,
    adapters, CLI. (Originally proposed as separate `@scope/*` packages;
    superseded 2026-12-24 by evidence — Radix/Leonardo/MCU/Primer/Spectrum
    all ship single-package engines — now one package: `lib/` engine with
    subpath exports + `src/` studio, CLI bin `cse`. Figma plugin later.
    Same engine everywhere = one source of truth.)
14. Verification: golden vectors from CSS Color 4 spec examples, property tests
    (10k random seeds: monotonic L, contrast guarantees, gamut honesty, lock invariance,
    round-trip deltaE), export snapshot tests, visual regression of preview surfaces.
15. Accessibility of the studio itself: keyboard-first sliders, forced-colors mode,
    reduced motion, screen-reader announcements of diagnostics, target sizes.
16. i18n: UI strings externalized; semantic color meanings are cultural (e.g. red/green
    market conventions differ) — meaning packs per locale/domain, never hardcoded.

## 4. Proposed architecture

```
inputs            seeds[] + locks + constraints (contrast targets, gamut target,
                  modes, density, platform targets, meaning pack)
   |
core engine       canonical OKLCH model, exact conversions, gamut mapping (CSS Color 4),
                  hue-aware ramp solver, contrast solver (WCAG 2.2 exact; APCA excluded, see gap 2),
                  CVD simulation (Brettel/Machado), deltaEOK
   |
system builder    families -> role scales -> semantic tokens -> component tokens
                  modes: light / dark / high-contrast / forced-colors / CVD variants
   |
validator         declared-pair-graph matrix, pass/warn/fail gates with severity counts,
                  diagnostics with metric/threshold/fix solver, lock-respecting fixes
   |
token graph       DTCG 2025.10 tokens + resolver, alias references, version diff
   |
adapters          CSS, Tailwind, MUI (hex), Material 3, Fluent 2, Primer, Atlassian,
                  Apple color sets, Compose, Figma variables, JSON
   |
surfaces          Studio web app (create/see/health/understand/export),
                  CLI for CI checks, docs site, (later) Figma plugin
```

## 5. Company compatibility matrix (what each demands)

- Apple: semantic dynamic colors by purpose, light/dark + increased contrast variants,
  never hardcode system values, Display P3. Adapter = color sets + semantic mapping.
- Microsoft Fluent 2: global ramp -> alias tokens -> component tokens; components
  consume aliases only; light/dark/high-contrast/brand themes by remapping aliases.
- GitHub Primer: base scales (0-13) -> functional tokens (fg/bg/border/control/button);
  themes: light, dark, dimmed, high-contrast, colorblind, tritanopia; base never used
  directly in product code.
- Atlassian: token grammar color.property.role.emphasis.state; choose by meaning,
  not by look; emphasis subtlest->boldest; states hovered/pressed/selected/focused.
- Google Material 3: seed -> HCT tonal palettes -> paired roles (primary/on-primary,
  container/on-container); standard/medium/high contrast schemes.
- Meta: no public token standard to target; adapter via CSS variables / StyleX-style
  tokens and semantic naming; do not claim Meta compatibility beyond that.
- Adobe Leonardo lesson: contrast ratio as input, not audit. Our solver does the same,
  plus roles, modes and adapters Leonardo does not ship.
- Radix lesson: every step has a job; publish the guarantee per step pair.

## 6. Phases

Phase 0 (decision): name, license, repo, scope (engine+studio vs studio only).
Phase 1 (core proof): single package — `lib/` engine modules core
  (zero-dependency TypeScript), solver, validator, adapters, cli +
  `src/` studio (structure migrated 2026-12-24 from the first 6-part
  monorepo; see docs/architecture.md). Exact color math + hue-aware ramp (per-hue gamut
  cusp found, chroma bell normalized to that cusp) + contrast solver + validator.
  Property tests: 1,000 random seeds per PR, 10,000 nightly. Golden vectors.
  No UI polish before proof.
Phase 2 (tokens + adapters): DTCG 2025.10 + resolver, CSS/Tailwind/MUI adapters,
  version diff. MUI adapter must reproduce current colors.json shape.
Phase 3 (studio): rebuild Create/See/Health/Understand/Export on the engine,
  design rulebook applied, accessibility of the tool itself.
Phase 4 (global adapters): Material 3, Fluent 2, Primer, Atlassian, Apple, Compose,
  Figma variables; CLI `check` for CI; docs + examples per adapter.
Phase 5 (adoption): open-source release, RFC process, benchmark page vs Leonardo/
  Radix/Material Theme Builder on published criteria, community feedback loop.

## 7. Success criteria (measurable)

- 10,000 random seeds (nightly; 1,000 per PR): zero contrast-guarantee violations on declared pairs,
  zero lock violations, gamut badges always truthful vs rendered hex.
- Every export round-trips: tokens -> adapter -> parsed back = same system (deltaE ~0
  where the target format allows; loss reported where it does not, e.g. hex).
- A real product (mui-layout-maker) runs on the generated MUI adapter unchanged.
- Docs let a new team generate, validate and ship a system without asking us.
- Honest limit: adoption by Apple/Microsoft/Meta/GitHub/Atlassian is their decision;
  our claim is compatibility + proof, never "they will follow this".

## 9. Sources

This blueprint originally carried no URLs (audit finding, 2026-12-24).
Its claims are now backed — or corrected — by: `docs/research-notes.md`
(formulas/constants with primary sources), `docs/research-premium.md`
(standards status + big-company systems), `docs/color-science-spec.md`,
and `docs/color-research-final-report.md` §13 (full source list) / §12
(contradictions + UNKNOWN). Where a blueprint claim has no source in
those files, treat it as proposal opinion, not evidence.

## 8. Decisions needed from Founder

1. Scope: (A) full engine + studio + adapters, staged by phase [recommended],
   (B) studio app only, better logic, MUI-first, (C) engine/library only, no studio.
2. Name: working title "Color System Engine" until end of Phase 0. HueForge is taken
   (npm color-scale package + live color-system tool). Seedtone also collides (existing
   color skill/CLI and unrelated brands). ChromaEngine: no clear collision found in
   search, which does not prove availability; npm scope, GitHub org, domain and
   trademark must each be checked before any name is claimed.
3. License: recommendation Apache-2.0, private first, open later (patent grant matters
   for enterprise adoption; MIT remains the simpler alternative). Founder to confirm.
