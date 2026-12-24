# Changelog

All notable changes to this project are documented here. The format is
based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and
this project adheres to [Semantic Versioning](https://semver.org/)
(see `CONTRIBUTING.md` for what counts as breaking, including token
renames). "Color System Engine" is a working title and `@cse` a
placeholder scope; nothing is published yet.

## [0.1.0] - Unreleased

First local build: engine + studio, private, not published to npm and
not deployed.

### Added

- `@cse/core` (zero runtime dependencies): exact OKLCH/OKLab/sRGB/
  Display-P3/XYZ/Lab/LCH conversions per CSS Color 4 (Candidate
  Recommendation), CSS Color 4 gamut mapping, deltaEOK, WCAG 2.2
  contrast, Machado et al. (2009) severity-1.0 CVD simulation,
  deterministic mulberry32 PRNG. No APCA, no HCT, no CMYK claims.
- `@cse/solver`: seed(s) + constraints → 8 families × 12 role steps ×
  4 modes (light, dark, light/dark high-contrast). Hue-aware ramps
  normalized to each hue's sRGB gamut cusp; dark/high-contrast
  re-authored per hue; contrast repair by construction; exact pins,
  locks, locked family seeds, semantic-anchor collision detection with
  smallest-change fixes; reproduce codes (`cse1.` base64url JSON) and
  deterministic `randomConfig`.
- `@cse/validator`: declared-pair-graph validation with pass/warn/fail
  gates (no numeric health score), metric-vs-threshold diagnostics with
  lock/pin-respecting fix patches, CVD-confusion and collision warnings.
  Disabled text is a legibility warning, never a failure (WCAG inactive
  exemption).
- `@cse/adapters`: 13 exporters, each with an honesty label — CSS,
  Tailwind v4, MUI hex `colors.json`, DTCG 2025.10 tokens + resolver,
  plain JSON, Material 3 / Fluent 2 / Primer / Atlassian / Apple
  mappings (naming only, not native generation), Compose, Figma-shaped
  JSON with loss report — plus `diffSystems` token diff.
- `@cse/cli`: `cse check` and `cse build` with exit codes 0 (pass/warn),
  1 (gate fail), 2 (usage/IO error), for CI.
- `@cse/studio`: Vite + React studio (Create / See / Health /
  Understand / Export) on the same engine as the CLI.
- Tests: package unit/golden tests, 1,000-seed deterministic property
  tests (monotonic L, zero gate fails, gamut-badge truth, round-trips,
  lock/pin invariance), integration tests (export round-trips,
  broken-pin gate-fail proof, CLI exit codes).
- Docs: `BLUEPRINT.md`, `docs/architecture.md`, `docs/research-notes.md`
  (every constant with its source; unverified items flagged),
  `docs/packages.md`, README with exact standards status and limits.

### Premium round (unreleased, on top of 0.1.0)

- Strict config validation everywhere (`validateSystemConfig`): unknown
  keys, NaN/non-finite energy, bogus harmony/gamut/temperature are clear
  errors in the solver, CLI config files and reproduce codes; non-finite
  colors can no longer format as NaN hex.
- Achromatic seeds produce tinted-neutral brand families (no invented
  red); seed lightness/chroma measurably anchor the solid step.
- Alpha is composited in contrast calculations and preserved in pins;
  seed/family-seed alpha is an explicit error, never silently dropped.
- `parseColor` is strict (junk rejected, no partial parses) and now
  covers `hsl()`, `lab()`, `lch()`, `oklab()` and
  `color(display-p3 …)` with CSS clamping.
- Validator high-contrast modes use AAA-grade thresholds (text 7:1,
  large-text/non-text 4.5:1); fix patches are verified by rebuild and
  withdrawn when they would not help or would increase failures.
- Tailwind dark blocks remap bare family vars; CSS adapter gains
  semantic success/warning/danger/info aliases, chart series and a
  forced-colors system-color block. CLI: empty `--adapter` errors,
  duplicates dedupe, gate failure writes nothing without `--force`,
  `--fail-on-warn` for CI.
- `diffSystems` sees on-solid changes, authored-OKLCH drift, and
  added/removed tokens.
- Data-viz categorical palette (`categoricalPalette` in core, solver
  `meta.categorical`, `dataviz` adapter) with CVD separation measured
  and reported.
- Studio: share URL carries the config in the hash, initial mode
  follows `prefers-color-scheme`/`prefers-contrast`, preview docs
  button really jumps to Understand, one gamut-label vocabulary.
- Docs: `docs/research-premium.md` (color science/history/big-company
  systems, MUST vs NOTE-ONLY with official sources).

### Known limits (0.1.0)

- Working title and `@cse` scope are placeholders; availability not
  checked, packages private, nothing published or deployed.
- Contrast guarantee covers declared pairs only; pins can break
  contracts by design and are reported, never overridden.
- Syntax/gradient/scrim packs are Phase 4+, not in this release (data-viz categorical shipped in the premium round).
- APCA excluded (not WCAG 2.2; license restricts to web content); CSS
  Color 5 features are progressive enhancement only; DTCG 2025.10 is a
  Community Group Report, not a W3C Standard.
