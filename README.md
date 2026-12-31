# Color System Engine (working title)

> **Status: 0.1.0, ready, not published.** The package is prepared for
> npm, but `private: true` stays as the publish gate until the founder
> approves publishing; removing that one line is the flip. The npm name
> `color-system-engine` was checked on 2026-12-31 and was not in the npm
> registry at check time (not claimed; trademark/domain not checked).
> Studio: https://color-system-engine.vercel.app ·
> Source: https://github.com/AltafEmpaxis/color-system-engine

**Seed(s) + constraints → solved color system → verified token graph →
adapters for every major platform/library → studio UI on the same engine.**

Most palette tools give you a ramp and leave contrast, dark mode, gamut
and token export to you. This project is an engine first: one canonical
OKLCH model, a hue-aware ramp solver, a validator that proves contrast
on a declared pair graph, and adapters that export the *same* solved
system to CSS, Tailwind, MUI, DTCG tokens and more. The studio web app
and the CLI are surfaces on that engine, not separate implementations.

## What it does

- **Input:** one to three brand seeds (hex or `oklch()`) — primary
  (main action), secondary (support), accent/tertiary (highlight under
  10% of the surface) — plus harmony, neutral temperature, energy
  (chroma budget), gamut target, exact pins, and locks. The studio's
  Add More stops at the recommended maximum of 3 with a warning;
  `analyzeBrandSeeds` (solver) reports hue clash (ΔH ≤ 15° and
  ΔEOK ≤ 0.14), semantic-zone collision, contrast conflicts and
  60-30-10 / 80-15-5 proportion with measured numbers and computed
  corrections. Neutral is a low-chroma tinted grey from the primary
  hue; success/warning/danger/info stay semantic, never brand roles.
- **Solve:** 8 families (primary, secondary, accent, neutral, success,
  warning, danger, info) × 12 role steps (1–2 background, 3–5 component,
  6–8 border, 9–10 solid, 11–12 text) × 4 modes (light, dark,
  light-high-contrast, dark-high-contrast). Each family's chroma bell is
  normalized to that hue's sRGB gamut cusp, so yellow peaks light and
  blue peaks dark instead of one fixed curve copied across hues. Dark
  and high-contrast modes are re-authored per hue, not inverted.
  Semantic solids sit on a lightness ladder (light mode: warning L 0.72,
  success 0.58, danger 0.48, info 0.46; warning–success gap 0.14) so
  meaning survives hue collapse under CVD simulation, text steps are
  solved into target contrast bands (not just the WCAG minimum), and
  adjacent ladder/bell steps are spread to differ by at least ~0.02
  deltaEOK (one JND) on rendered hex.
- **Verify:** a declared pair graph — **260 contracts, 520 pair results**
  (130 contracts per mode group × 2 groups, each checked in 2 modes;
  generated from step roles, not a cross-product) — checked with WCAG 2.2
  ratios on the rendered hex. Contracts cover step-11 text on steps 1–3
  (its own tint surface included), step-12 text on steps 1–5, step-8
  strong border on steps 1–2, on-solid labels on steps 9–10, neutral
  text on every family's step 3, the focus ring (primary step 8 on
  neutral 1–2 and primary 3), and placeholder text (neutral 11 on
  neutral 1/3 — placeholder is not WCAG-exempt). Decorative step-6/7
  borders carry advisory visibility floors (warning only). Output is
  pass/warn/fail gates with metric-vs-threshold diagnostics and
  smallest-change fixes. There is deliberately **no numeric health
  score**. Disabled/inactive text is a legibility warning, never a gate
  failure (WCAG inactive-component exemption). CVD confusion and
  brand/semantic hue collisions are reported as warnings with fixes.
  Semantic anchor hues are reserved zones; a nearby chromatic seed may
  nudge an anchor by **at most ±5°** toward itself (proximity-weighted;
  an achromatic seed never nudges) — anchors are not frozen, and this
  doc no longer claims otherwise. Pins/locks are never overridden.
  High-contrast modes use AAA-grade thresholds (text 7:1, non-text
  4.5:1); on-solid labels are gated as large text at 4.5:1 even in HC,
  because a mid-lightness solid cannot reach 7:1 against any label
  color. Every suggested fix patch is verified by rebuilding the system
  with it — a patch that would increase gate failures is withdrawn,
  never suggested.
- **Export:** 13 adapters (table below), plus a token diff between two
  system versions ("what changed, by how much deltaEOK").

## Quickstart

Requires Node.js (developed on Node 24) and npm. From the repo root:

```bash
npm install            # install dependencies (one package, no workspaces)
npm run build:lib      # build the library (lib/ -> dist/, ESM + .d.ts)
npm run build          # build the studio website (src/ -> dist-studio/)
npm test               # full test suite (vitest), incl. 1,000-seed property tests
npm run typecheck      # tsc --noEmit across lib, studio and tests
npm run lint           # typecheck + no-placeholder grep gate
```

Studio (Vite + React, same engine):

```bash
npm run dev            # dev server; Vite prints the local URL
```

CLI (after `npm run build:lib`):

```bash
# Validate a seed; exit 0 = gates pass (warnings allowed), 1 = gate fail,
# 2 = usage/IO error. --json prints the full validation result.
node dist/cli/main.js check --seed '#3366FF'
node dist/cli/main.js check --config my-config.json --json

# Export tokens (all adapters, or a comma-separated subset).
# build writes nothing when gates fail unless --force; --fail-on-warn
# makes warnings exit 1 in both commands.
node dist/cli/main.js build --seed '#3366FF' --out ./tokens
node dist/cli/main.js build --seed '#3366FF' --out ./tokens --adapter css,dtcg,mui
```

A config file is a JSON `SystemConfig`, e.g.
`{"seed":"#3366FF","harmony":"triadic","energy":1.1,"pins":{"primary-9":"#112233"}}`.

Library use (subpath exports; see `docs/packages.md` for the API):

```ts
import { buildSystem } from 'color-system-engine/solver';
import { validateSystem } from 'color-system-engine/validator';
import { adapters } from 'color-system-engine/adapters';

const system = buildSystem({ seed: '#3366FF' });
const { gates, pairs, diagnostics } = validateSystem(system);
const css = adapters.find((a) => a.id === 'css')?.export(system);
```

## Architecture

One package, TypeScript strict, ESM, no workspaces: `src/` is the website,
`lib/` is the library that will go to npm, `npm run dev` runs the website.
One compute path everywhere: studio, CLI and tests all call the same
solver + validator. The library has zero runtime dependencies (`dependencies`
is empty; React/Vite are devDependencies for the studio only), and
`files: ["dist"]` means an npm tarball ships the compiled library + CLI bin
only — never the studio, tests or docs.

```
lib/                publishable engine, zero dependencies -> dist/
  index.ts          main entry (solver + types)
  core/             exact color math      (color-system-engine/core)
  solver/           seed(s)+constraints -> solved system  (/solver)
  validator/        declared-pair gates + diagnostics     (/validator)
  adapters/         exporters + diff                      (/adapters)
  cli/              cse build / cse check (the package bin)
src/                Vite + React studio on the same engine -> dist-studio/
tests/              property (1,000 seeds) + integration + structure tests
docs/               architecture.md, packages.md, research-notes.md,
                    color-science-spec.md, color-research-final-report.md,
                    color-research-audit.md, research-premium.md
```

Boundary, enforced by `tests/structure.test.ts` and the lint gate: `lib/`
imports no React, no bare packages and no studio code (`node:` builtins
only in `lib/cli/`); the studio reaches the engine only through the public
package name (`color-system-engine/<subpath>`), never relative paths into
`lib/` internals.

Canonical model is OKLCH; hex is an encoding. Every rendered hex is the
CSS Color 4 gamut-mapped sRGB value (hold L/H, reduce chroma, with the
spec's JND/clip acceptance), and sRGB / Display-P3 badges state the
truth about the authored color. Full detail: `docs/architecture.md`;
every formula and constant with its source: `docs/research-notes.md`.

## Adapters and honesty labels

Every adapter labels itself. "Native format" means we generate that
format directly; "mapping" means our solved OKLCH roles are filled into
another system's vocabulary — it is **not** that system's native
generation, and we do not claim otherwise.

| Adapter | Output | Honesty |
|---|---|---|
| `css` | CSS custom properties (OKLCH, 4 modes) + canonical semantic/component tokens (`background` = neutral-1, `surface` = neutral-2, …) | Native format |
| `tailwind` | Tailwind CSS v4 `@theme` tokens + `@custom-variant dark` bound to the same `data-theme` switch that remaps the variables | Native format |
| `mui` | MUI `colors.json` palette, light + dark, incl. MUI's official alpha action/text/divider values as `rgba()` | Native shape, **hex only** (no `nativeColor`); wide-gamut colors are gamut-mapped sRGB hex |
| `dtcg` | DTCG 2025.10 tokens + resolver | Native format: structured OKLCH objects with hex fallback, alias references, per-mode primitives + resolver (resolver tool support is still uneven, so flat files are emitted too) |
| `json` | Plain solved-system JSON | Native format |
| `dataviz` | Categorical chart palette, **default 7 series** (CSS + JSON, light/dark), every mark ≥3:1 on its background | Native format; measured separation + background contrast with explicit `passes` flags — `passes=false` is surfaced, never hidden. **Sequential/diverging palettes are not provided** (rules exist in the research report, no exact ladder, so none is invented; see `notProvided` in the JSON) |
| `material` | Material 3 role names | **Mapping only** — not HCT / Material You dynamic-color generation |
| `fluent` | Fluent 2 alias token names | **Mapping only** |
| `primer` | Primer `fgColor`/`bgColor`/`borderColor` names | **Mapping only** |
| `atlassian` | Atlassian `color.property.role.emphasis.state` names | **Mapping only**, filled by meaning |
| `apple` | Apple `.colorset` Contents.json (light/dark/increased-contrast, sRGB) | **Mapping only**; Apple system colors are never hardcoded |
| `compose` | Android Compose `Color(0xFFRRGGBB)` | Native values, sRGB hex (lossy for Display-P3) |
| `figma` | Figma variables-shaped JSON + loss report | Shaped JSON only — the official Figma import path is DTCG JSON; use the `dtcg` adapter for import |

## Standards status — exactly as it is

- **CSS Color 4** is a W3C **Candidate Recommendation**, not a finished
  Recommendation. Our conversions and gamut mapping follow it (Ottosson
  OKLab matrices as adopted by the spec).
- **CSS Color 5** is a W3C **Working Draft**. Anything from it is
  progressive enhancement only, never a core claim.
- **WCAG 2.2** is the contrast gate (W3C Recommendation). Ratios are
  exact and never rounded up: 4.499:1 fails a 4.5:1 requirement.
- **APCA is excluded.** It is not part of WCAG 2.2, WCAG 3 has not chosen
  a contrast algorithm, and the APCA license restricts use to web
  content. No gate or diagnostic depends on APCA, and we never claim
  "WCAG 3 compliant". If APCA ever ships, it will be a separate optional
  advisory module with its license note.
- **DTCG 2025.10** is a Design Tokens Community Group **Final Community
  Group Report — not a W3C Standard** and not on the W3C Standards
  Track. We emit its Format/Color/Resolver shapes as specified.
- **HCT / Material Color Utilities** are not in the core (canonical model
  stays OKLCH). An HCT module, if added, will be optional and outside
  the zero-dependency core.
- **CVD simulation** uses the Machado, Oliveira & Fernandes (2009)
  severity-1.0 matrices, implemented in our own code with citation. The
  paper restrains its tritan model, so tritan output is approximate and
  labeled as such. Intermediate severities are not approximated.
- **No adoption claims.** Apple, Microsoft, Meta, GitHub and Atlassian
  each run their own system. Our claim is compatibility through adapters
  plus proof, never "they will follow this".

## Honest limits

- **Contrast guarantee covers declared pairs only** — the contracts in
  `defaultContracts()`. Arbitrary foreground/background combinations you
  invent are not guaranteed; add a contract if you need one checked.
- **Pins can break contracts on purpose.** A pin is exact and never
  moved; if it fails contrast, the validator fails the gate and says so
  (there is a test proving exactly this). Monotonicity and zero-fail
  properties are stated for pin-free configs.
- **Hex is lossy.** Out-of-sRGB authored colors render as gamut-mapped
  hex; badges tell you when that happened. MUI/Compose/Figma exports are
  sRGB; Display-P3 survives only where the format carries it.
- **Color packs are Phase 4+**: syntax highlighting, gradients,
  scrims/alpha state layers, shadow tint, map colors. Categorical
  data-viz shipped (default 7, measured `passes` surfaced);
  sequential/diverging palettes are **not provided** — the research
  report gives rules but no exact lightness/chroma ladder, so the
  adapter says so instead of inventing one.
- **Powerless hue threshold is an engineering deviation.** Achromatic
  colors carry `h: null` (CSS powerless/missing hue, serialized as
  `none`). The null threshold is chroma < 4e-6, far below the ~0.02 the
  research report discusses: nulling at 0.02 would erase real neutral
  tint direction (ramps use chroma 0.005–0.025) and break round-trips
  by up to a full JND. Documented in `lib/core/convert.ts`.
- **Harmony/mood language is heuristic**, labeled as such; the measured
  parts (contrast, gamut, deltaEOK, monotonicity) are the guarantees.
- **Name checked on npm only** (2026-12-31: not in the registry at check
  time; not claimed, trademark/domain not checked). The package stays
  `private: true` as the publish gate; nothing is published to npm yet.
  After a founder-approved publish, install with
  `npm install color-system-engine` (Node.js >= 20; developed/tested on
  Node 24).
- Golden vectors are computed from the spec matrices and cross-checked
  against published conversions; literal spec-example vectors still need
  transcribing from the CSS Color 4 text before anyone claims "spec
  golden vectors" (see `docs/research-notes.md` §1.9/§7).

## Verification

How to verify (counts change as tests are added, so this README does
not hardcode a test total — run the commands):

| Check | Command / expected |
|---|---|
| Library build | `npm run build:lib` — `lib/` -> `dist/` (ESM + .d.ts, CLI bin with shebang) |
| Studio build | `npm run build` — `src/` -> `dist-studio/`; visual pass is the founder's live test, not claimed here |
| Full test suite | `npm test` — vitest, 9 test files (`lib/**/*.test.ts` + `tests/`); the run itself prints the current test count |
| Property tests (`tests/property.test.ts`) | 1,000 deterministic seeds: monotonic L, zero gate fails, truthful gamut badges, round-trips, lock/pin invariance |
| Integration tests (`tests/integration.test.ts`) | Export round-trips, gate-fail proof, CLI exit codes 0/1/2 against built `dist/cli/main.js` |
| Typecheck + lint gate | `npm run lint` — strict TS + honesty/boundary grep gate |
| Contracts / adapters | 260 contracts / 520 pair results (`defaultContracts()`), 13 adapters — both countable from the API, see `docs/packages.md` |
| Slider performance | Build + validate measured ~18.5 ms per slider step in the 2026-12-24 fix round (down from ~54 ms; machine-dependent, re-measure before quoting) |

Property-test policy: 1,000 random seeds per PR, 10,000 nightly
(`CSE_PROPERTY_SEEDS=10000`). A property failure is reported with its
seed and config, never silenced by weakening the assertion.

## Contributing and license

See `CONTRIBUTING.md` (RFC/deprecation/semver policy, property-test
policy, no-approximation rule) and `CHANGELOG.md`.

Licensed under the Apache License, Version 2.0 — see `LICENSE`.
Third-party formulas are implemented from their published sources with
attribution in code and `docs/research-notes.md` (Ottosson/CSS Color 4,
Machado et al. 2009, mulberry32 by Tommy Ettinger / bryc, public domain).
