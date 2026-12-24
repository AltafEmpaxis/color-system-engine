# Contributing

"Color System Engine" is a working title. The project is one package
(`lib/` engine + `src/` studio, no workspaces), private and unreleased
(0.1.0); these rules are
written now so the codebase is governable like infrastructure from the
first public release, not retrofitted later.

## Ground rules

1. **No approximations in the core.** Every formula and constant comes
   from a cited primary source recorded in `docs/research-notes.md`
   before it lands in code. If a value cannot be verified against a
   primary source, it is flagged UNVERIFIED there and does not ship as a
   claim. Labeled approximations (simplified contrast models, naive
   CMYK, identity-blended CVD severities, rounded third-party matrices
   of murky provenance) are rejected, however convenient.
2. **Honesty labels are part of the API.** Adapters state native format
   vs naming/mapping; gamut badges state sRGB/Display-P3 truth; limits
   are written in the README in the same change that introduces them.
   Never claim adoption by, or native generation for, another company's
   system. Never claim "WCAG 3 compliant" (APCA is excluded from core;
   see README "Standards status").
3. **Guarantees are stated with their scope.** Contrast is guaranteed
   on declared pairs only. Pins are exact and may break contracts; the
   validator reports that, the solver never overrides a pin or lock.
4. **One engine.** Studio, CLI and tests call the same solver/validator.
   A fix that only patches a surface is not a fix.
5. **Docs move with code.** Counts (contracts, adapters), thresholds
   and guarantees in README/docs are updated in the same change that
   moves them; test totals are never hardcoded (they stale) — point at
   `npm test` instead. Historical research files keep their old
   numbers only when labelled historical.
6. **Attribution stays.** Third-party formulas are implemented from
   published sources with citation in code (Ottosson/CSS Color 4,
   Machado et al. 2009, mulberry32). Do not copy third-party code or
   text without a compatible license and its notice.

## Property-test policy

- **1,000 deterministic random seeds per PR** (`tests/property.test.ts`,
  default). Properties: strict L monotonicity per family/mode (pin-free
  configs), validator `gates.fail === 0` with no failing declared pair,
  gamut-badge truth vs rendered hex (deltaEOK ≤ 0.02), seed round-trip,
  lock invariance and pin exactness on a sampled subset.
- **10,000 seeds nightly**: `CSE_PROPERTY_SEEDS=10000 npx vitest run tests/property.test.ts`.
- The seed stream is deterministic (mulberry32, fixed master seed), so
  any failure reproduces from the reported seed index + config.
- **Never weaken an assertion to make a run pass.** A property failure
  is a defect: keep the failing assertion, report seed + evidence, fix
  the engine (or, if the property itself is wrong, change it through an
  RFC that says why, with the old property's failure kept in the record).
- New solver/validator behavior ships with property coverage in the same
  change. Keep the per-PR runtime sane (the 1,000-seed suite is
  budgeted under ~60 s); sample expensive sub-properties instead of
  dropping them.

## RFCs

Changes that need an RFC (a short markdown doc, discussed and recorded
before implementation):

- New/changed public API in any `lib/` module, new adapter, new mode/family/
  step-role semantics.
- Any change to a guarantee's scope (pair contracts, thresholds,
  monotonicity, badge semantics) or to standards posture (e.g. adding
  APCA anywhere, HCT module, CSS Color 5 dependency).
- Token naming/grammar changes, reproduce-code format changes.
- License, name/scope, or governance changes.

An RFC states: problem, options considered, decision, guarantee/limit
impact, migration path. Small bug fixes and internal refactors with no
API/guarantee change do not need one.

## Versioning and deprecation

Semantic Versioning for the single package (library subpaths version
together until there is a reason to split):

- **Major**: breaking API change; token rename/removal (a rename is
  breaking, full stop); reproduce-code incompatibility; guarantee-scope
  reduction; adapter output shape change that breaks consumers.
- **Minor**: additive API/adapter/mode; new diagnostics; output
  additions that existing consumers can ignore.
- **Patch**: bug fixes that restore documented behavior, including
  color-value corrections toward the cited formulas (called out in the
  changelog with before/after values, since downstream snapshots move).

Deprecation: mark in code and docs, emit `$deprecated` (with replacement
named) in DTCG output where applicable, keep working for at least one
minor release, remove only in a major. Every release updates
`CHANGELOG.md` in the same change; unreleased work stays under
"Unreleased" until it actually ships.

## Development

```bash
npm install
npm run build:lib    # library: lib/ -> dist/ (tsc, ESM + .d.ts)
npm run build        # studio website: src/ -> dist-studio/ (vite)
npm test             # vitest: lib tests + tests/ property & integration
npm run lint         # typecheck + no-placeholder grep gate
npm run dev          # studio dev server
```

TypeScript strict everywhere; the library (`lib/`) keeps zero runtime
dependencies — React/Vite stay devDependencies, and `lib/` imports no
React, no bare packages and no studio code (`node:` only in `lib/cli/`;
guarded by `tests/structure.test.ts` and the lint gate). Before claiming a change works: build, full tests,
property suite green, and (for studio changes) the studio built and
checked — a green build alone is not proof.
