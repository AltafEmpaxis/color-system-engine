# Changelog

All notable changes to this project are documented here. The format is
based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and
this project adheres to [Semantic Versioning](https://semver.org/)
(see `CONTRIBUTING.md` for what counts as breaking, including token
renames). Version 0.1.0 is ready but not published yet; `private: true`
in `package.json` is the publish gate.

## [0.1.0] - Ready, not published

### Added

- npm publish preparation: package metadata (author, keywords, homepage,
  bugs, repository, engines, publishConfig), `prepublishOnly` gate
  (lint + test + build:lib), explicit `files` allowlist, pack dry-run and
  packed-tarball smoke test. Publishing itself still needs founder
  approval and the one-line `private: true` flip.

- Multi-seed brand colors: studio Add More up to the recommended
  maximum of 3 brand seeds (primary = main action, secondary =
  support, accent/tertiary = highlight under 10%), with role
  assignment/swap, harmony-based suggestions (analogous ±30°,
  complementary 180°, triadic 120°), measured hue-clash /
  semantic-clash / contrast-conflict checks with computed correction
  suggestions, 60-30-10 and 80-15-5 proportion previews, brand-tinted
  neutral from the primary hue, and an info section stating which
  rules are WCAG law vs design heuristic. Solver exports
  `analyzeBrandSeeds`, `suggestBrandSeed`, `brandSeedConfigPatch`,
  `hueDistance`, `BRAND_ROLE_INFO`, `BRAND_HARMONY_OFFSETS` and
  `MAX_RECOMMENDED_BRAND_SEEDS` (zero-dependency, like the rest of
  `lib/`); `SEMANTIC_ANCHORS`/`SemanticFamily` moved to
  `lib/solver/brand-seeds.ts` as their single home, re-exported from
  the solver entry unchanged. Single-seed flow is unchanged.


### Changed

- Structure: 6-part npm-workspaces monorepo (`packages/*` + `apps/studio`,
  `@cse/*` imports) migrated to a single package — `lib/` zero-dependency
  publishable engine (core/solver/validator/adapters/cli, subpath exports
  `color-system-engine/core` etc., CLI as the `cse` bin, `files: ["dist"]`)
  + `src/` Vite React studio + `tests/` + `docs/`, one `package.json`, no
  workspaces. No logic or API behavior change; boundary guarded by
  `tests/structure.test.ts` and the lint gate.

First local build: engine + studio, private, not published to npm and
not deployed.

### Added

- `color-system-engine/core` (`lib/core/`) (zero runtime dependencies): exact OKLCH/OKLab/sRGB/
  Display-P3/XYZ/Lab/LCH conversions per CSS Color 4 (Candidate
  Recommendation), CSS Color 4 gamut mapping, deltaEOK, WCAG 2.2
  contrast, Machado et al. (2009) severity-1.0 CVD simulation,
  deterministic mulberry32 PRNG. No APCA, no HCT, no CMYK claims.
- `color-system-engine/solver` (`lib/solver/`): seed(s) + constraints → 8 families × 12 role steps ×
  4 modes (light, dark, light/dark high-contrast). Hue-aware ramps
  normalized to each hue's sRGB gamut cusp; dark/high-contrast
  re-authored per hue; contrast repair by construction; exact pins,
  locks, locked family seeds, semantic-anchor collision detection with
  smallest-change fixes; reproduce codes (`cse1.` base64url JSON) and
  deterministic `randomConfig`.
- `color-system-engine/validator` (`lib/validator/`): declared-pair-graph validation with pass/warn/fail
  gates (no numeric health score), metric-vs-threshold diagnostics with
  lock/pin-respecting fix patches, CVD-confusion and collision warnings.
  Disabled text is a legibility warning, never a failure (WCAG inactive
  exemption).
- `color-system-engine/adapters` (`lib/adapters/`): 13 exporters, each with an honesty label — CSS,
  Tailwind v4, MUI hex `colors.json`, DTCG 2025.10 tokens + resolver,
  plain JSON, Material 3 / Fluent 2 / Primer / Atlassian / Apple
  mappings (naming only, not native generation), Compose, Figma-shaped
  JSON with loss report — plus `diffSystems` token diff.
- CLI (`lib/cli/`, bin `cse`): `cse check` and `cse build` with exit codes 0 (pass/warn),
  1 (gate fail), 2 (usage/IO error), for CI.
- Studio (`src/`): Vite + React studio (Create / See / Health /
  Understand / Export) on the same engine as the CLI.
- Tests: package unit/golden tests, 1,000-seed deterministic property
  tests (monotonic L, zero gate fails, gamut-badge truth, round-trips,
  lock/pin invariance), integration tests (export round-trips,
  broken-pin gate-fail proof, CLI exit codes).
- Docs: `BLUEPRINT.md`, `docs/architecture.md`, `docs/research-notes.md`
  (every constant with its source; unverified items flagged),
  `docs/packages.md`, README with exact standards status and limits.

### Implementation round (2026-12-24, on top of 0.1.0)

Research-report top-10 fixes landed; docs synced in the same round
(fix #10). No push/deploy/publish in this round.

#### Fixed

- `maxChroma` blue cusp bug: binary search stopped at the first gamut
  exit on the non-monotonic blue ray and under-reported by ~15%.
  Replaced with an analytic cubic-root boundary (outermost in-gamut
  interval; pure blue c 0.313214 now found), plus a rounded-ray
  razor-edge correction so `maxChroma` agrees with `inSrgb` at the
  boundary.
- Powerless hue: achromatic colors now carry `h: null` (serialized
  `none`, never 0/NaN). Threshold chroma < 4e-6 — a documented
  deviation from the report's ~0.02, which would erase neutral tint
  direction and break round-trips.
- Semantic CVD collapse: semantic solids sit on a lightness ladder
  (light: warning L 0.72, success 0.58, danger 0.48, info 0.46;
  warning–success gap 0.14) so confusable pairs separate by lightness
  when hue collapses under simulation.
- Doc falsehoods corrected: semantic anchors are nudged at most ±5°
  by a nearby seed (not "never moved"); Bradford round-trip error is
  ~1.6e-7 (not ~1e-4); alpha compositing is space-neutral Porter–Duff
  (engine composites in gamma-encoded sRGB like browsers), not
  "linear correct, encoded legacy".

#### Changed

- Contract graph grown to **260 contracts / 520 pair results**:
  step-11 text on its own step-3 tint surface, focus-ring contracts,
  named placeholder contracts (not WCAG-exempt), decorative step-6/7
  advisory floors (warning only). HC modes gate text 7:1 / non-text
  4.5:1; on-solid stays large-text 4.5:1 in HC (a mid-lightness solid
  cannot reach 7:1 against any label).
- Text steps solved into target contrast bands per mode (validator
  warns outside); adjacent ladder/bell steps differ by >= ~0.02
  deltaEOK on rendered hex.
- Canonical semantic tokens across CSS/Tailwind/DTCG
  (`background` = neutral-1, `surface` = neutral-2, …); Tailwind
  emits `@custom-variant dark` bound to `data-theme`; MUI export
  includes official alpha action/text/divider values.
- Categorical data-viz default is 7 series, every mark >= 3:1 on its
  background, separation/background `passes` flags surfaced in every
  export. Sequential/diverging palettes are explicitly **not
  provided** (no exact ladder in the research; not invented).
- Studio slider build+validate measured ~54 ms -> ~18.5 ms
  (machine-dependent).
- Docs: README/architecture/packages/spec synced to the single-package
  structure and current counts (test totals no longer hardcoded —
  `npm test` prints them); BLUEPRINT marked superseded in part by the
  final research report; Part 5 of the final report (CVD/tokens)
  converted from Roman Hindi to Devanagari.

#### Known limits (this round)

- Sequential/diverging palettes, syntax/gradient/scrim packs: not
  provided yet, by design.
- Spec-text golden vectors, DTCG resolver `version` re-verification,
  forced-colors mode: still open (spec §12).
- Heuristic numbers (ladder/bell/bands, CVD 0.07 floor) are labelled
  heuristic and property-tested, not primary-source laws.

### Premium round (included in 0.1.0, ready, not published)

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

- npm name checked 2026-12-31 (not in the registry at check time, not
  claimed; trademark/domain not checked); package `private: true` is
  the publish gate, nothing published to npm yet.
- Contrast guarantee covers declared pairs only; pins can break
  contracts by design and are reported, never overridden.
- Syntax/gradient/scrim packs are Phase 4+, not in this release (data-viz categorical shipped in the premium round).
- APCA excluded (not WCAG 2.2; license restricts to web content); CSS
  Color 5 features are progressive enhancement only; DTCG 2025.10 is a
  Community Group Report, not a W3C Standard.
