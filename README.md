# Color System Engine (working title)

> **Status: 0.1.0, unreleased, local development.** "Color System Engine"
> is a working title and `@cse` is a placeholder package scope; neither
> name has been checked for npm/GitHub/domain/trademark availability or
> claimed. Nothing here is published. See `BLUEPRINT.md` for the full
> proposal and the decisions still open.

**Seed(s) + constraints → solved color system → verified token graph →
adapters for every major platform/library → studio UI on the same engine.**

Most palette tools give you a ramp and leave contrast, dark mode, gamut
and token export to you. This project is an engine first: one canonical
OKLCH model, a hue-aware ramp solver, a validator that proves contrast
on a declared pair graph, and adapters that export the *same* solved
system to CSS, Tailwind, MUI, DTCG tokens and more. The studio web app
and the CLI are surfaces on that engine, not separate implementations.

## What it does

- **Input:** a primary seed (hex or `oklch()`), optional locked extra
  family seeds, harmony, neutral temperature, energy (chroma budget),
  gamut target, exact pins, and locks.
- **Solve:** 8 families (primary, secondary, accent, neutral, success,
  warning, danger, info) × 12 role steps (1–2 background, 3–5 component,
  6–8 border, 9–10 solid, 11–12 text) × 4 modes (light, dark,
  light-high-contrast, dark-high-contrast). Each family's chroma bell is
  normalized to that hue's sRGB gamut cusp, so yellow peaks light and
  blue peaks dark instead of one fixed curve copied across hues. Dark
  and high-contrast modes are re-authored per hue, not inverted.
- **Verify:** a declared pair graph (text/border/on-solid contracts
  generated from step roles, not a cross-product) checked with WCAG 2.2
  ratios on the rendered hex. Output is pass/warn/fail gates with
  metric-vs-threshold diagnostics and smallest-change fixes. There is
  deliberately **no numeric health score**. Disabled/inactive text is a
  legibility warning, never a gate failure (WCAG inactive-component
  exemption). CVD confusion and brand/semantic hue collisions are
  reported as warnings with fixes; semantic anchors are never moved and
  pins/locks are never overridden. High-contrast modes use AAA-grade
  thresholds (text 7:1, large/non-text 4.5:1), and every suggested fix
  patch is verified by rebuilding the system with it — a patch that
  would increase gate failures is withdrawn, never suggested.
- **Export:** 13 adapters (table below), plus a token diff between two
  system versions ("what changed, by how much deltaEOK").

## Quickstart

Requires Node.js (developed on Node 24) and npm. From the repo root:

```bash
npm install            # install workspace dependencies
npm run build          # build all packages, then the studio
npm test               # full test suite (vitest), incl. 1,000-seed property tests
npm run typecheck      # tsc --noEmit across packages, studio and tests
npm run lint           # typecheck + no-placeholder grep gate
```

Studio (Vite + React, same engine):

```bash
npm run studio         # dev server; Vite prints the local URL
```

CLI (after `npm run build:packages`, or the full build above):

```bash
# Validate a seed; exit 0 = gates pass (warnings allowed), 1 = gate fail,
# 2 = usage/IO error. --json prints the full validation result.
node packages/cli/dist/main.js check --seed '#3366FF'
node packages/cli/dist/main.js check --config my-config.json --json

# Export tokens (all adapters, or a comma-separated subset).
# build writes nothing when gates fail unless --force; --fail-on-warn
# makes warnings exit 1 in both commands.
node packages/cli/dist/main.js build --seed '#3366FF' --out ./tokens
node packages/cli/dist/main.js build --seed '#3366FF' --out ./tokens --adapter css,dtcg,mui
```

A config file is a JSON `SystemConfig`, e.g.
`{"seed":"#3366FF","harmony":"triadic","energy":1.1,"pins":{"primary-9":"#112233"}}`.

Library use (workspace packages; see `docs/packages.md` for the API):

```ts
import { buildSystem } from '@cse/solver';
import { validateSystem } from '@cse/validator';
import { adapters } from '@cse/adapters';

const system = buildSystem({ seed: '#3366FF' });
const { gates, pairs, diagnostics } = validateSystem(system);
const css = adapters.find((a) => a.id === 'css')?.export(system);
```

## Architecture

npm workspaces, TypeScript strict, ESM. One compute path everywhere:
studio, CLI and tests all call the same solver + validator.

```
packages/core       @cse/core       zero runtime dependencies: exact color math
packages/solver     @cse/solver     seed(s)+constraints -> solved system (depends: core)
packages/validator  @cse/validator  declared-pair gates + diagnostics (core, solver)
packages/adapters   @cse/adapters   exporters + diff (core, solver)
packages/cli        @cse/cli        cse build / cse check for CI
apps/studio         @cse/studio     Vite + React studio on the same engine
tests/              property (1,000 seeds) + integration tests (vitest)
docs/               architecture.md, research-notes.md, packages.md
```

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
| `css` | CSS custom properties (OKLCH, 4 modes) | Native format |
| `tailwind` | Tailwind CSS v4 `@theme` tokens | Native format |
| `mui` | MUI `colors.json` palette, light + dark | Native shape, **hex only** (no `nativeColor`); wide-gamut colors are gamut-mapped sRGB hex |
| `dtcg` | DTCG 2025.10 tokens + resolver | Native format: structured OKLCH objects with hex fallback, alias references, per-mode primitives + resolver (resolver tool support is still uneven, so flat files are emitted too) |
| `json` | Plain solved-system JSON | Native format |
| `dataviz` | Categorical chart palette (CSS + JSON, light/dark) | Native format; CVD separation measured and reported, not guaranteed for every count |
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
  advisory package with its license note.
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
- **Color packs are Phase 4+**: data-visualization palettes, syntax
  highlighting, gradients, scrims/alpha state layers, shadow tint, map
  colors. Not in 0.1.0, on purpose — core proof first.
- **Harmony/mood language is heuristic**, labeled as such; the measured
  parts (contrast, gamut, deltaEOK, monotonicity) are the guarantees.
- **Name and scope are placeholders** (working title, `@cse` scope)
  until availability checks and a founder decision. Packages are
  `private: true`; nothing is published to npm.
- Golden vectors are computed from the spec matrices and cross-checked
  against published conversions; literal spec-example vectors still need
  transcribing from the CSS Color 4 text before anyone claims "spec
  golden vectors" (see `docs/research-notes.md` §1.9/§7).

## Verification

Verified locally 2026-12-24 (node 24, npm workspaces). No push/deploy/publish.

| Check | Result |
|---|---|
| Root build (`npm run build`) | Pass — 5 packages + studio |
| Full test suite (`npm test`) | 7 files, 98 tests, all passed (~35 s) |
| Property tests (`tests/property.test.ts`) | 1,000 deterministic seeds: monotonic L, zero gate fails, truthful gamut badges, round-trips, lock/pin invariance |
| Integration tests (`tests/integration.test.ts`) | Export round-trips, gate-fail proof, CLI exit codes 0/1/2 |
| Typecheck + lint gate | Pass — strict TS clean, honesty gate clean |
| Studio dist build | Pass — JS 310 kB (99 kB gzip), CSS 19 kB; preview HTTP 200. Visual pass is the founder's live test, not claimed here |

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
