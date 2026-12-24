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
- `@cse/adapters`: 12 exporters, each with an honesty label — CSS,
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

### Known limits (0.1.0)

- Working title and `@cse` scope are placeholders; availability not
  checked, packages private, nothing published or deployed.
- Contrast guarantee covers declared pairs only; pins can break
  contracts by design and are reported, never overridden.
- Data-viz/syntax/gradient/scrim packs are Phase 4+, not in this release.
- APCA excluded (not WCAG 2.2; license restricts to web content); CSS
  Color 5 features are progressive enhancement only; DTCG 2025.10 is a
  Community Group Report, not a W3C Standard.
