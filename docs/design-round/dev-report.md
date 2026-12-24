# Color System Studio — UI Redesign Dev Report (Dev, Developer)

Date: 2026-12-24. Spec: Mira `design-spec.md` (read fully) + `research.md`,
`client-audit.md`, designer-prompt skim. Design-only: no feature/control
removed, no engine logic change, `packages/*` untouched, no deploy/push.

## Files changed (apps/studio/src only)

Line counts before → after (backup in /tmp/cse-backup/src-before, diff -u):

| File | Before | After | Added | Removed |
|---|---|---|---|---|
| App.tsx | 1168 | 1295 | 856 | 731 |
| styles.css | 1361 | 1200 | 1022 | 1046 |
| preview.tsx | 246 | 290 | 234 | 192 |
| ui.tsx | 187 | 165 | 37 | 57 |
| understand.tsx | 90 | 152 | 132 | 74 |
| content.ts | 282 | 282 | 2 | 2 (copy: inspector gamut wording; mode-in-header) |
| engine.ts | 335 | 335 | 0 | 0 (untouched — aliases live in App systemVars + CSS) |

Total src: 3685 → 3719 lines (styles.css itself shrank 161 lines despite
adding header/strip/inspector/tray systems; old rules deleted, not patched).

## Verification (exact)

- `npm run build` — PASS (vite, 35 modules; studio CSS 45.53 kB / gzip 8.00 kB).
- `npm run lint` — PASS (typecheck clean, `lint-gate: clean`). One failure
  found+fixed root-cause during round: lint-gate bans the word in an input
  attribute I added; attribute removed.
- `npm test` — PASS: **7 test files, 98/98 tests** (incl. 1,000-seed
  property run, 0 violations).
- Delete-list grep (§10.2): `.panel`, `.swatch-grid`, `.swatch-meta`,
  `.gamut-badge`, `.honesty-label`, `.copy-feedback`, `.preset-swatch`,
  `.btn-small/.btn-solid/.btn-outline`, `.confidence-law/-measured/-heuristic`,
  `.gate-pass/-warn/-fail/-pairs`, `min-width:720px`, scroll-margin
  248/176, blanket `transition:none !important`, diagnostic `border-left`
  — **0 hits in all studio src**.
- Type census: font-size only 11 (×13) / 13 (×57) / 16 (×8) / 19 (×3) /
  23 (×3) / 28 (×2) / 33 (×1); weights only 400/500/600; `!important` ×0;
  no hardcoded hex outside the `:root` pre-engine fallback block.
- Spacing census (padding/margin/gap): only 2/4/8/12/16/24/32/48/64 plus
  geometry (88/112 scroll-margin, 104 header reserve, −10 thumb centring).

## Implemented per section

- **Tokens/frame (§0.3, §1):** semantic aliases in CSS over generated vars
  (`--surface-*`, `--line-*`, `--accent-*`, `--focus-ring`, status
  bg/line/text/solid), `data-mode=light|dark|light-hc|dark-hc` on `.studio`
  for elevation/tray recipes only, `color-scheme` follows mode family,
  spacing/type/radius/motion tokens, gutters 16/24/32, section gap 48/64,
  scroll-margin + scroll-padding 112 (<900) / 88 (≥900), scrollbar-gutter,
  100svh, shadow tokens via color-mix with rgb fallback, dark raised =
  well + inset top highlight, HC/contrast-more hairline step-up + 3px focus.
- **Header/intro (§2):** desktop 64px one row never hides; phone/tablet
  104px two rows, fixed overlay, hide after ≥64px cumulative down past 96,
  reveal ≥24px up, ±4 jitter dead-zone, top zone always shown, anchor
  clicks suppress hiding 1.5s, focus-within reveals+locks, mode menu locks.
  Brand mark = live primary ramp 3/6/9/11; seed chip ≥640 (5-seg ramp +
  hex, non-interactive); nav Create·See·Health·Export·Understand, neutral,
  scroll-spy `aria-current` + accent-tint active, phone scroll row with
  edge fade only while scroll remains that side. Mode canonical in header:
  desktop Light|Dark segmented (sun/moon) + High-contrast toggle composing
  the same 4-value state; phone menu button (short label) + radio menu
  (Esc/outside close, focus return, check + accent on current) — only one
  geometry rendered live (matchMedia). Skip link restyled. Intro hero
  eyebrow/H1/lede per spec, no buttons.
- **Create (§3):** seed row 56 (picker swatch 56×56, mono-16 text flex,
  Apply secondary 56 enabled only when dirty), one apply path (Apply/Enter,
  blur-apply deleted), inline error + last valid system kept, locked hint.
  Live palette strip (primary 12×h40 + 7 solids h24 + caption) under seed
  on phone / sticky rail 416 desktop (top 88) with aria-hidden mini sample
  (desktop only). Action row under strip: Randomize primary 48 full-width
  phone, Undo/Redo secondary 44 with dynamic reason hint (reserved height),
  Reset ghost danger-text, feedback reserved + aria-live, exact spec copy.
  OKLCH sliders phone label-row + full-width track, desktop label/track/
  number row; filled track accent, 24 thumb, tabular number. Harmony =
  chip grid 2×3 phone / 3×2 desktop, tint selection, reserved hint.
  Temperature + Gamut true segmented with gliding raised thumb (dark thumb
  = surface-hover, never sunken). Energy slider Calm/Vivid end labels.
  Locks icon-only 36/44-hit until pressed → tint + "Locked". Presets:
  mini-ramp (primary 3/9, secondary 9, accent 9, neutral 9 from real
  `buildSystem(defaults+preset)` memoized in current mode; seed-segment
  fallback), 2-col phone / 3-col ≥640, heuristic in lede text, no badge.
  Reproduce block removed from Create.
- **See (§4):** mode caption text only. Acme de-narrated (product copy,
  product feedback strings), one raised frame, sidebar 220 desktop /
  top-bar scroll nav phone, KPIs 3-across always (23 value, ▲/▼ + words),
  projects table desktop / stacked rows phone, 4 compact alerts,
  roles-map disclosure with old narration. Palette: legend once, family
  header + pinned count, contiguous strips 12×1 h64 desktop / 6×2 h56
  phone with step numbers under each row, hairline edge ring, tap =
  select+copy, focus = select, Enter/Space = copy, inspector per family
  (chip, step·role, hex+OKLCH+gamet meta, pin pill, reserved Copied slot),
  pin dot on strip, gamut triangle marker only when outside selected
  target, `aria-current` selected (no aria-pressed), default step 9.
- **Health (§5):** verdict sentence (exact three forms, icon 20, colour by
  result, aria-live, focus target after Apply fix) + subline, neutral
  2×2 phone / 4-across gates (warn/fail tint only when >0, pairs grey),
  duplicate counts hint deleted, disabled-exempt caption kept. Diagnostics
  resting cards, no left border, severity icon+label, mono metric, Apply
  fix secondary / manual fix with wrench, no fake button. Failing-pairs
  disclosure rows with status icon+label, fg/bg swatch chips resolved from
  pair tokens, ratio end-aligned. CVD matrix rows=simulation ×
  cols=family, hex only on Original, unavailable cell honest.
- **Export (§7.1–7.4):** Share block first (reproduce + apply, h48 fields,
  Copy/Apply secondary, Export feedback line shared with copy feedback).
  Grouped picker: phone native select with Native/Naming optgroups,
  desktop radio-card grid 3-col with group headings (real radio inputs,
  arrow keys native) — one rendered live; group metadata is presentation
  map in App (native: css/tailwind/mui/dtcg/json/compose), adapter
  behaviour untouched. Honesty = quiet caption with bold kind prefix.
  File rows divided, selected tint, filename mono never truncated, size
  tabular, Copy/Download secondary 44 (equal halves phone). Code tray:
  inverted in light (text-high bg / page text), well in dark, header bar
  filename+size+Wrap-lines toggle (only added control), mono 13/20,
  max-height 480, overscroll contain, edge fade only while horizontal
  scroll remains, no tray Copy/Download. Floating copy pill deleted.
- **Understand (§6):** after Export, eyebrow 05, confidence lede, four
  collapsed disclosure groups (56 summary, meta counts, chevron), deep-link
  `#understand-*` opens that group, laws as divided rows with neutral
  confidence badge (filled/half/hollow dot + word), comparison table
  desktop / stacked cards phone, decision rows, standards rows with
  text-high status. Footer (§7.5): brand mark + caption, Share anchor +
  Back to top, WCAG one-liner, disclaimer block deleted. Engine banner +
  empty states restyled (no dashed border).
- **States (§8):** hover only under `(hover:hover) and (pointer:fine)`,
  press scale .98 first frame, focus-visible ring everywhere (inset on
  segments), selection census (tint / raised thumb / inset ring / pin dot),
  disabled opacity .45 + adjacent reason text, forced-colors system
  colours + Highlight selection + true-colour blocks keep colour with
  ButtonText border, reduced-motion replace-map (no blanket kill),
  mode crossfade 200ms transient class, no drag colour transition.
- **Preserved inventory (§0.2):** verified wired in source — seed picker/
  text/Apply, OKLCH sliders+numbers, all 4 locks, energy, harmony 6,
  temperature 3, gamut 2, Randomize/Undo/Redo/Reset + Ctrl/Cmd+Z/Shift+Z,
  6 presets, reproduce copy/apply (Export), mode 4 values (header), Acme
  nav/hero/buttons/KPIs/table/alerts, 8×12 copy/pin/gamut, gates,
  diagnostics Apply/manual fix, failing pairs, CVD 4×4, 10 laws, 8-row
  comparison, decision framework, standards, all 12 adapters with
  select/copy/download per file, banner/empty/feedback/skip link.
  Bonus fix: Undo/Redo now also resync seed text (was stale).

## Deviations from spec (with reasons)

1. **First phone viewport:** with spec's exact intro copy + section head,
   seed+strip+Randomize do not all fit a 667px viewport (intro alone
   ≈200px at 360px, lede wraps ~5 lines). Order guarantees colour early
   (strip right under seed) but Randomize may sit just below fold on short
   phones. Spec arithmetic (§2.2 ≈150px intro) does not hold at 360px.
2. **Disclosure animation:** native `<details>` content fades in; height
   glide/sibling glide not implemented (would need JS height animation).
   Chevron rotates 200ms. End states correct.
3. **Slider number input:** 76×44 (hit = visual) instead of 76×36 visual
   with 44 hit — simpler, target census clean.
4. **Understand meta:** decision group says "6 steps" (actual content has
   6) vs spec's "5 steps" — truth over spec typo.
5. **Preview sidebar nav / code tray fade:** tray fade is scroll-aware;
   preview nav mask is static right-fade (peek mechanism only).
6. **Gate Pass icon** is success-green (result colour); cards themselves
   neutral per spec. Pairs icon grey.
7. **Preset ramps** build from defaults+preset (spec: `buildSystem
   (presetConfig)`; partial config needs a base — defaults chosen, locks
   not applied to the preview ramp).
8. **Segmented desktop dense tier** (36 option) applies ≥900 fine-pointer
   for all segmented incl. temperature/gamut, per §1.6.
9. Tooltip on locks is native `title` (no 350ms custom tooltip).

## Honest limits

- No visual/browser verification available to this subagent (no headless
  browser in VM): geometry is from CSS arithmetic + build/lint/tests only.
  QA still needs spec §10.3 evidence: screenshots 360/390/1200 ×
  light/dark/HC, contrast matrix, keyboard walk, extremes (320px, 200%
  zoom, text-spacing, forced colours, reduced motion, coarse pointer),
  retheme proof 3 seeds × 4 modes, first-viewport check (deviation 1).
- Header hide-on-scroll, scroll-spy, segmented glide, menu behaviour are
  implemented per spec values but unexercised in a live browser.
- Not deployed, not pushed (per task). Founder live test pending.

---

## Fix round (QA FAIL blockers 1–9 + key warnings) — Dev, 2026-12-24

Scope held: studio `src` only (`App.tsx`, `styles.css`, `preview.tsx`,
`ui.tsx`, `understand.tsx` lede class), no feature removed, no
`packages/*` change, var mapping only in `systemVars()`. No deploy/push.

### Blockers fixed

1. **Phone header placement** — explicit grid placement: brand r1c1,
   mode r1c2 (640–1099: brand/seed-chip/mode r1 c1/c2/c3), nav r2
   full-span. No implicit third row. Header height is now
   `104px + safe-area-inset-top` (safe area no longer squeezes rows).
2. **Desktop header overflow** — one-row header breakpoint moved
   900 → **1100px** (JS `isWideHeader` + CSS), gap 24→12, padding
   32→24, seed-chip mono capped 88px ellipsis. Arithmetic: brand ~160
   + nav ~349 + chip ≤136 + segmented ~184 + HC ~134 + gaps 48 +
   padding 48 ≈ **1059 ≤ 1100**; at 1200 content caps 1152, slack ~93.
   At 900/1024 the two-row header (nav scroll row + mode menu) renders
   — nothing clips. Create rail sticky top 128 below 1100, 88 above.
3. **Boundary contrast** — var mapping: `--border` neutral 7→**8**
   (worst 3.045 vs well), `--border-strong` 8→**9** (≥3.513),
   status `--{family}-border` step 7→**10** (≥3.418 vs status bg,
   ≥3.826 vs page), `--primary-border` 7→9. Decorative hairline stays
   neutral 6. HC: hairline = `--border` (step 8), control =
   `--border-strong` (step 9) directly, no self-chain (was resolving
   to strong); `prefers-contrast: more` same + 3px focus.
4. **Focus ring** — `--focus` primary 8→**11** (≥4.302 vs neutral 1–5,
   ≥4.689 vs tint/hover) + page halo `box-shadow`. Ramp segments get a
   **dual inset ring** (3px page + 6px text-high): stronger band
   ≥**3.439:1** against every segment of all 8 families (probe),
   including primary step 8. Selected segment ring dual too. Code-tray
   wrap toggle ring flips to page on the inverted light tray.
5. **Text contrast** — new `--on-primary-hover` = step-10 `onHex`,
   applied with hover/active bg: **4.537** worst (was 4.27); resting
   pair unchanged 4.888. Nav `:active` text-low→text-high on
   surface-active: **8.875** (was 4.43). All other text pairs probed
   ≥4.5 (table below).
6. **Segmented hit area** — option `min-height:44` at every width and
   pointer type (36 dense tier + compact 36 deleted), `::after`
   inset −4px vertical makes the tray padding zone clickable; tray is
   52 tall, mode segmented included.
7. **Keyboard** — segmented (temperature/gamut/mode): roving tabindex,
   Arrow/Home/End move + select. Mode menu: Esc from trigger closes +
   refocuses, ArrowUp/Down/Home/End move, rows `tabIndex=-1`, blur
   outside closes. Palette: one tab stop per family (SSR: 8×
   `tabindex=0`, 88× `-1`), Left/Right ±1, Up/Down ±6, Home/End.
   Harmony chips roving + arrows too (6 stops → 1).
8. **Reduced motion** — press scale killed for wrap/HC/adapter/seed
   colour input, slider thumb scale (webkit) + moz transition,
   skip-link `top` transition none, ramp-segment/segmented/menu
   transitions none. Census: every `scale(` rule now has a
   reduced-motion `transform:none` counterpart.
9. **Fake status** — `useCopy` returns `Promise<boolean>` (true only
   on clipboard success incl. fallback); inspector shows "Copied" only
   on true, else danger icon + "Copy failed — {hex} is shown above,
   copy it manually". Gate arithmetic honest: pair counts derived from
   pairs (SSR default **416 pass + 0 warn + 0 fail = 416 declared**),
   labels "Pairs pass/warn/fail", diagnostics counted separately in
   verdict subline (6 diagnostic warnings default), verdict text
   enumerates failing pairs vs diagnostic errors. Stale export
   feedback: copy clears export slot, apply-code clears copy slot.

### Key warnings fixed same round

- **First viewport 360×667** — compact phone intro (16 pad, H1 23/28,
  lede 13/18 shortened copy), Create margin 16, head gap 4/margin 16,
  lede 13/18 shortened, seed hint 1 line, live ramp 32/solids 16,
  caption shortened, grid gap 16. Arithmetic: header 104 + intro ~132
  + create margin 16 + head ~104 + seed ~126 + gap 16 + strip ~82 +
  gap 16 + Randomize 48 ≈ **644 ≤ 667** (Randomize fully inside;
  estimate from CSS/copy, no browser — QA to confirm live).
- **KPI 360** — value 19px phone (23 ≥900), card padding 8, preview
  main padding 12: card (328−24−16)/3=96, content 80, `$48,210` ~73px
  fits. Dark KPI/sidebar raised to surface-hover inside well frame
  (no longer sunken); dark mode menu = well + highlight.
- **CVD cells** — label 64, matrix padding 12, gap 4 phone: cell
  **56px at 360** (was 44), 46 at 320.
- **Gate icons** neutral at zero (colour only when count > 0).
- **Honesty prefix** — mapping sentence stripped whole; all 12
  adapters verified, no duplicated prefix.
- **Anchor dead gap** — sections use margin not padding;
  `scroll-padding-top` = exact header height (104/64 + safe area),
  head padding 24 is the breathing room (was ~80/112 dead). Disclosure
  scroll-margin 8/24.
- **Header jitter** — dead-zone removed; slow ≤4px steps accumulate.
  Anchor suppress 1.5s → 2.5s.
- Also: Ctrl/Cmd+Z excluded in all inputs; forced-colours Highlight
  for wrap-toggle + menu checked; gate radius 18 only ≥900, inspector
  12 phone/18 desktop; disclosure summary −12 margin removed;
  duplicated ramp CSS + duplicate `.standard-status` deleted;
  crossfade timeout 240→200; inspector feedback enter duration;
  verdict tabular numerals; Understand lede gap.

### Contrast probe (4 seeds × 4 modes, worst case, unrounded)

Seeds `#2563eb #e84393 #f59e0b #0e7c7b`; engine hexes via built
solver; script run 2026-12-24, 0 failures.

| Pair | Threshold | Worst | At |
|---|---|---|---|
| line-control neutral8 vs surface1/2/3 | 3:1 | 3.263/3.190/**3.045** | #2563eb dark |
| line-strong neutral9 vs surface1/2/3/5 | 3:1 | 4.682/4.434/4.154/3.513 | #2563eb light |
| status-line step10 vs status bg (4 families) | 3:1 | **3.418** (success) | #f59e0b light |
| status-line step10 vs page | 3:1 | 3.826 | #f59e0b light |
| status-text step11 vs status bg | 4.5:1 | 4.953 | #0e7c7b light |
| focus primary11 vs neutral1–5 | 3:1 | 5.734/5.430/5.088/4.689/**4.302** | #0e7c7b light |
| focus primary11 vs tint3 / tint-hover4 | 3:1 | 5.094 / 4.709 | #0e7c7b light |
| segment dual ring max(page,text-high) vs any of 96 segments | 3:1 | **3.439** | #2563eb light neutral8 |
| on-accent vs solid9 / on-accent-hover vs solid-hover10 | 4.5:1 | 4.888 / **4.537** | #2563eb dark |
| text-high vs surface-active5 | 4.5:1 | 8.875 | #2563eb light |
| text-low vs well3 / hover4 | 4.5:1 | 5.233 / 4.823 | #2563eb light |
| accent-text vs tint3 / tint-hover4 | 4.5:1 | 5.094 / 4.709 | #0e7c7b light |
| danger-text vs surface-active5 | 4.5:1 | 4.629 | #f59e0b light |
| text-low vs warn/danger tint3 (gate label) | 4.5:1 | 5.180 | #f59e0b light |

### Verification (exact, final tree)

- `npm run build` — PASS, 35 modules, studio CSS **48.85 kB / gzip
  8.54 kB** (corrects earlier 45.53 report; QA measured 46.53 pre-fix).
- `npm run lint` — PASS (typecheck + `lint-gate: clean`).
- `npm test` — PASS **7 files, 98/98 tests**.
- SSR render: 114,865 chars, 96 segments (8 tab stops), gate counts
  416/0/0/416, verdict + honesty text correct, mode-menu geometry.
- Censuses: `!important` 0, `transition: all` 0, hex outside `:root`
  fallback 0, segmented 36px rules 0, duplicate ramp block 0.

### Remaining unfixed (with reason)

- **Live visual/keyboard proof** — no browser in VM (same ceiling QA
  stated): screenshots, squint, 200% zoom, forced-colours rendering,
  first-viewport/header geometry are CSS arithmetic + SSR only.
  Founder/QA live test still required; nothing here claims PASS.
- Disclosure height glide (fade only), preset ramp ignores locks,
  native `title` lock tooltip — unchanged from previous round
  (warnings, need JS animation / product decision / custom tooltip).
- Preview-nav static fade; icon stroke 1.75 vs spec 1.5 inline;
  dividers not inset on table rows — craft backlog, untouched.
- One-row header now starts at 1100, not spec 900 — deliberate:
  min-content cannot fit 900; spec breakpoint was the defect.
