# Color System Studio — UI Redesign QA Report (Quinn, QA)

Date: 2026-12-24. Independent verdict; QA did not fix code. Spec: Mira
`design-spec.md` §9 claim table (84 applicable D-IDs). Also read
`dev-report.md`, `research.md`, `client-audit.md`,
`~/workspace/team/designer-prompt.md` §7/§7.1. Source audited:
`apps/studio/src/{App.tsx,styles.css,preview.tsx,ui.tsx,understand.tsx}`
(+ `content.ts`/`engine.ts` for counts/wiring).

```
Surface(s):        Color System Studio single page (Create/See/Health/Export/Understand)
Build / branch:    local working tree, no deploy/push; build rerun 2026-12-24
Date:              2026-12-24   Designer: Mira   QA: Quinn (verdicts below)
Condition (7 axes): stakes low-medium / frequency occasional-long-dwell /
                   expertise mixed / reversibility full / convention strong
                   category grammar / data density high / input phone-first
                   touch+keyboard, page wears generated vars
Preserved items:   checked Y — §0.2 inventory item-by-item in §3 below;
                   all present in source/SSR, defects are placement/geometry/
                   semantics, not missing features (except keyboard patterns)
Reference set:     Rhea set (Radix, Leonardo/Spectrum, M3, Linear, Geist) —
                   mechanisms only, no copied assets found
```

## 0. Methods and evidence ceiling (plain)

- **No browser in VM**: `which chromium/google-chrome/playwright` empty, no
  Firefox, no Python Playwright. **Screenshots 360/390/1200 × light/dark/HC,
  squint thumbnails, keyboard walk in a live browser, forced-colours /
  reduced-motion / 200%-zoom rendering: NOT TESTED.** Per designer-prompt §7,
  search/calculation-only evidence caps user-visible verdicts at PARTIAL;
  PASS below is only for census/code-provable claims. Blocker-tier gaps are
  FAIL, never PARTIAL (§7.1).
- **SSR/headless render**: `tsx` + `react-dom/server` render of `App`
  succeeded, 113,377 chars, `data-mode="light"`, generated vars inline;
  counts in rendered HTML: 96 ramp segments, 6 preset cards, 12 adapter
  `<option>`s (phone geometry is the SSR default). SSR proves presence/
  wiring shape, not layout.
- **Build/lint/tests rerun (exact)**: `npm run build` exit 0, vite 35
  modules, studio CSS **46.53 kB / gzip 8.21 kB** (Dev reported
  45.53/8.00 — discrepancy noted, §6); `npm run lint` exit 0
  (typecheck + `lint-gate: clean`); `npm test` exit 0, **7 files, 98/98
  tests**, incl. 1,000-seed property run 0 violations.
- **Censuses** (grep/python over `styles.css` + tsx, denominators in §2),
  **geometry arithmetic** from CSS rules (§1), **contrast matrix** computed
  unrounded from engine hexes for 4 seeds × 4 modes (§2.2), **functional
  wiring** by code inspection (§3), **engine probes** via built packages
  (adapters/gates/encode/random, §3).

**Overall: FAIL** — Blocker FAILs D-02, D-09, D-16, D-21, D-21.2, D-79,
D-95, D-128, D-130 (plus Warning FAILs D-47, D-82, D-105, D-110, D-116,
D-135). Release gate (§7: zero Blocker FAILs) is not met. The redesign
structure is largely implemented; the failures are measurable geometry,
contrast/boundary, header placement, first-viewport, and data-truth
defects, several undeclared by Dev.

## 1. Geometry arithmetic (CSS rules, no screenshot)

Inner width = viewport − 2×gutter (16 <640, 24 ≥640, 32 ≥900, max 1200).

| Width | Inner | Segment (6×2 / 12×1) | Gate card | Preset card | KPI card | CVD cell |
|---|---|---|---|---|---|---|
| 320 | 288 | 48.0×56 | 138 | 138 | 80.0 | 34.0 |
| 360 | 328 | 54.7×56 | 158 | 158 | 93.3 | 44.0 |
| 390 | 358 | 59.7×56 | 173 | 173 | 103.3 | 53.5 |
| 640 | 592 | 98.7×56 | 139 (4-across) | 189.3 | 181.3 | 112.0 |
| 900 | 836 | 69.7×64 | 200 | 270.7 | 181.3 | 155.0 |
| 1200 | 1136 | 94.7×64 | 275 | 370.7 | 281.3 | 230.0 |

- Segments ≥44 wide at every width incl. 320 (48). Strip phone height
  112 + numbers 2×(4+16) ; desktop 64 + 20. Inspector min-height 64.
- KPI card phone: preview main padding 16×2 + grid gaps 16 ⇒ card 93.3 at
  360, content 69.3 after padding 12×2. Spec §4.2 claimed ≈104 (forgot
  preview padding). `$48,210`/`12,480` at 23px tabular ≈78–91px > 69.3 ⇒
  value overflows its card at 360, still tight at 390 (content 79.3).
- CVD cell phone: matrix padding 16×2 + label 88 + gaps 32 ⇒ cell 44.0 at
  360 (spec claimed 54, forgot matrix padding), 34.0 at 320; Original hex
  (`overflow-wrap:anywhere`, 11px mono) wraps inside 34–44px.
- Seed row phone 360: picker 56 + gaps 16 + Apply ≈100 (13/600 label +
  padding-inline 16×2) ⇒ text input ≈156 (spec estimated 168/Apply 88);
  320 ⇒ ≈116. Hex fits; `oklch()` scrolls in field as spec allows.
- Slider track phone = full inner 328 (label row above); desktop 1200
  controls column 688 − label-row 236 − gap 16 ⇒ track ≈436; desktop 900
  controls 836−416−32=388 ⇒ track ≈136.
- Header: phone rows 56+48=104, `scroll-margin-top`/`scroll-padding-top`
  112 = 104+8 ✓; desktop 64, margin 88 = 64+24 ✓; sticky rail `top:88` ✓.
  **But** `.section{padding-top:48/64}` + `.section-head{padding-top:24}`
  means an anchored heading lands ≈184px (phone) / ≈176px (desktop) below
  viewport top — 80/112px of dead space under the header.
- **Desktop header overflow ≥900**: flex row min-content estimate brand
  ≈160 + nav ≈349 + seed chip ≈103 + segmented ≈184 + HC toggle ≈134 +
  gaps 4×24=96 + padding 64 ≈ **1090px** > 900 (and >1024). Wordmark/nav/
  segmented/HC are `nowrap`; only the seed chip can shrink. One-row header
  cannot fit its own breakpoint; mode control is clipped/overflows until
  ≈1090px. A long `oklch()` seed in the chip makes it worse.
- **Phone header grid placement**: `.header-inner` is grid
  `minmax(0,1fr) auto` / rows 56/48; DOM order brand, seed-chip (hidden
  <640), nav (`grid-column:1/-1`), mode-menu-wrap (no placement). Sparse
  auto-placement puts brand r1c1, nav r2, then mode wrap in an **implicit
  third row below the 104px header** (header has fixed height, no
  overflow clip) — mode button renders under the header over page content,
  not in row 1. At 640–899 seed-chip/mode have definite columns (2/3) but
  auto rows after the full-span nav; same risk. This is code-arithmetic
  evidence; live confirmation still required, but placement must be made
  explicit regardless.
- First phone viewport (360×667), cumulative from CSS + copy lengths:
  header reserve 104 + intro ≈248 (pad 32, eyebrow 16, H1 2 lines 64,
  lede ≈5 lines 120, gaps 16) = 352; + Create head ≈208 (section pad 48,
  eyebrow/H2 2 lines/lede 2 lines/margin) = 560; + seed field ≈144 = 704;
  + live strip ≈140 = 844; + action row ≈72 = 916. **Seed row bottom is
  already below 667; strip and Randomize are far below.** At 390×844 strip
  bottom ≈820 (inside), Randomize still below. Dev deviation 1 understates
  this (see §5).
- 320px: no fixed-width overflow found except KPI value, CVD hex wrap,
  wordmark+mode-button ≈316px total (fits, no slack), mode menu 248 fits.
  `min-width:0` census ×36, `minmax(0,1fr)` used consistently.

## 2. Censuses and contrast

### 2.1 Census results (styles.css unless stated)

- Font sizes: only 11×13 / 13×57 / 16×8 / 19×3 / 23×3 / 28×2 / 33×1
  (87 declarations) — house scale exact, killed sizes 0. Weights only
  400×2 / 500×13 / 600×47. Line-heights 16/18/20/24/28/32/36 only.
  Tracking −0.02/−0.015/−0.01/+0.08em only.
- `!important` ×0; `transition:all` ×0; cubic-bezier only the 3 spec
  tokens ×1 each; durations only via `--dur-*` tokens (140/200/280/160).
- Hardcoded hex outside `:root` fallback block: **0** in CSS. In tsx:
  `#2563eb` ×4 in App.tsx (2 in error-copy examples, 2 as colour-input
  fallback when no system) + default seed in content.ts. Named
  black/white only in masks/highlight/shadow fallbacks. `rgb()` outside
  `:root`: shadow fallbacks `rgb(0 0 0/.08|.16|.24)` ×4 and dark top
  highlight `rgb(255 255 255/.07)` ×4 — spec-sanctioned.
- Radius: card18 ×12, control12 ×16, dense8 ×9, sm6 ×4, pill999 ×12,
  strip corner compositions; no other values. Gate radius 12 phone →
  18 at ≥640 (spec: desktop; at 640 card is 139 wide, 18 = 13% — toy
  proportion the deviation was meant to avoid). Inspector 18 at all
  widths. Preset 12 → 18 at ≥900 ✓.
- Spacing (padding/margin/gap px): 2/4/8/12/16/24/32/48/64 plus geometry
  88×3/104/112×3 (scroll/header), −12 (disclosure summary
  `margin-inline:-12px`, breaks the start edge), −10 (thumb centring).
  Pin/gamut marker insets 6px are off-scale geometry. Dev's spacing
  census omitted −12/6.
- Delete list (§10.2): `.panel .swatch-grid .swatch-meta .gamut-badge
  .honesty-label .copy-feedback .preset-swatch .btn-small .btn-solid
  .btn-outline .confidence-law/-measured/-heuristic .gate-pass/-warn/
  -fail/-pairs`, `min-width:720px`, scroll-margin 248/176, blanket
  `transition:none !important`, dashed empty border — **0 hits** in studio
  src. Dev's "`border-left` 0 hits" is inaccurate: 3 hits remain
  (ramp-segment edge borders, styles.css:718/735/795; diagnostic left
  border is gone). `248px` ×1 is mode-menu `min-width`, not scroll-margin.
- Button variants in tsx: `btn-primary`×2 (Randomize + preview),
  `btn-secondary`×11, `btn-ghost`×3, `btn-large`×1, `btn-danger-text`×1 —
  sprawl collapsed ✓. Other button-like families: harmony-chip,
  segmented-option, lock/pin/wrap pill, preset-card, adapter-card,
  file-name, nav/preview-nav, mode-menu-row, ramp-segment.
- Hover: all 25 `:hover` rules inside `@media (hover:hover) and
  (pointer:fine)` (styles.css:1111+) ✓, plus one reduced-motion
  `.preset-card:hover` transform-none. No hover-only meaning except lock
  `title` tooltip.
- Touch targets (CSS): primary 48, seed row 56, standard 44, harmony 48,
  preset ≥44, file Copy/Download 44, disclosure 56, roles-map 44,
  mode-menu row 48, adapter card 56, slider row 44 / thumb 24,
  lock/pin/wrap 36 visual + `::after{inset:-4px}` = 44 hit ✓.
  **Exceptions**: segmented option 36 at ≥900 fine-pointer
  (styles.css:425-428) and mode `segmented-compact` option 36
  unconditionally (styles.css:423) — tray padding is not part of the
  button, so hit area is 36, not the spec's claimed 44. Ramp segment
  height 56/64, width ≥48 ✓.
- Duplicate CSS: ramp-segment edge-border rule block duplicated verbatim
  (styles.css:711-719 and 732-738); `.standard-status` colour declared
  twice. Debt, contradicts "deleted, not patched" in spirit.
- Accent census: `--accent-*` used only for primary action, selection
  tint/text, slider fill/thumb, skip link, mini/preview solid — discipline
  holds. `--accent-line` defined, never used.

### 2.2 Contrast matrix (unrounded, worst of 4 seeds × 4 modes)

Seeds `#2563eb #e84393 #f59e0b #0e7c7b`, engine hexes, WCAG ratio.
Text pairs mostly pass with margin: text-high/page 11.83, text-low/page
5.90, text-low/card 5.59, text-low/well 5.23, accent-text/tint 5.09,
status-text/bg 4.95–5.42, tray light 11.83, tray dark 10.49,
on-accent/solid 4.89. **Failures:**

| Pair | Worst ratio | Threshold | Where |
|---|---|---|---|
| `--line-control` (neutral 7) on page/card/well | 1.78 / 1.69 / 1.59 | 3:1 non-text | input/select/secondary-button boundary |
| status line (step 7) on status bg | 1.54–1.61 | 3:1 | alert/chip/gate-tint borders |
| `--focus-ring` (primary 8) on well | 2.84 | 3:1 | focus over segmented tray / wells |
| focus ring on primary step-8 segment | 1.00 (same colour) | 3:1 | ramp segment inset ring; only inner page ring separates |
| on-accent on accent-solid-hover (step 10) | 4.27 (`#e84393` light) | 4.5:1 | primary button hover/active |
| text-low on surface-active (step 5) | 4.43 (`#2563eb` light) | 4.5:1 | pressed nav/ghost/secondary text |
| hairline (neutral 6) on page | 1.34 | decorative | dividers (not a failure; recorded) |

Spec D-21/D-21.2 were designer "Not checked" with QA matrix required;
the matrix now fails them. The engine pair graph evidently does not
cover on-primary-on-step-10, text-low-on-step-5, or step-7 boundaries
at 3:1 — chrome consumes pairs the validator never declared.

### 2.3 Retheme / data-mode

- All chrome colours via generated vars → semantic aliases in CSS
  (`.studio` alias block); `systemVars()` writes generated roles only.
  Retheme probe: page/solid/text hexes differ per seed and per mode
  (4 seeds × 4 modes, e.g. `#2563eb` light page `#F9FCFF` solid
  `#255FDF`, dark `#050709`/`#2E67E3`, dark-HC `#010203`/`#427EFB`) ✓.
- `data-mode` branches elevation only: dark raised = well + inset
  highlight (preview, inspector, mini-sample, segmented thumb), dark
  tray = well. **Exceptions**: mode menu stays `--surface-page` (step 1,
  darkest) in dark — sunken overlay; KPI cards `--surface-card` (2)
  inside dark preview frame `--surface-well` (3) — sunken; sidebar (2)
  inside frame (3) likewise. HC: `--line-hairline:var(--line-control)`
  with `--line-control:var(--line-strong)` in the same rule resolves
  hairline to **strong**, not control as spec §1.5 requires; focus 3px ✓.
  `prefers-contrast:more` steps hairline only, focus stays 2px.

## 3. Functional wiring audit (code inspection + engine probes)

Preserved inventory §0.2: **all present**. Verified wired:

- Seed: picker (commitLive), text + Apply (**dirty-only**:
  `disabled={locks.seed || !seedDirty}`, App.tsx seed row), Enter = same
  path, blur-apply absent, invalid → inline error + system kept + text
  kept, hint + locked reason. OKLCH L/C/H sliders + number inputs
  (clamped), fieldset disabled when locked.
- Rules: Energy slider+number+lock (0.4–1.5, Calm/Vivid), Harmony 6 chips
  + lock + reserved hint, Temperature 3 segmented + lock, Gamut 2
  segmented (no lock, reason in hint). Segmented glide via
  `--seg-index` transform 200ms; dark thumb surface-hover.
- Actions: Randomize (primary 48, locks passed to `randomConfig` —
  probe: seed lock preserved), Undo/Redo (history + pending-live base,
  seed text resynced), Reset (defaults, feedback names undo, no confirm),
  Ctrl/Cmd+Z / Shift+Z (excluded in text inputs/select/textarea; **not**
  excluded in number/range inputs — app undo hijacks native undo there).
- Presets: 6 cards, mini-ramp from real `buildSystem(defaults+preset)`
  in current mode, apply respects locks, feedback line.
- Locks: 4 toggles, icon-only until pressed → tint + "Locked",
  `aria-pressed`, native `title`. Pins: inspector toggle, dot on strip,
  family pinned count, exact hex via config pins. Randomize/reproduce:
  encode/decode round-trip probed ✓; Share block in Export only.
- Mode: desktop Light|Dark segmented + HC toggle composing 4-value
  state; phone menu button + 4 radio rows; only one geometry rendered
  (`matchMedia('(min-width:900px)')`); `data-mode` + `color-scheme`
  update together; See caption text only. Placement defects §1.
- See: Acme nav 4 / hero / 3 buttons + product feedback / 3 KPIs
  (▲▼ + words) / table 4 rows desktop + stacked rows phone / 4 alerts /
  roles-map disclosure. Palette 8×12 strips, tap = select+copy,
  focus = select, Enter/Space = copy, inspector (chip/step·role/hex/
  OKLCH/gamut/pin/feedback), default step 9, `aria-current` selected,
  gamut triangle only outside selected target, pin dot.
- Health: verdict sentence (3 exact forms, aria-live, focus target after
  Apply fix), gates 2×2/4-across, diagnostics Apply-fix (patch, pins/
  locks merged) / manual-fix text, failing-pairs disclosure with fg/bg
  chips resolved from pair tokens + ratio, CVD matrix 4 rows × 4
  families, hex on Original only, unavailable cell honest.
  **Data-truth defect**: default config probe — gates
  `{pass:416, warn:6, fail:0}`, pairs 416 **all pass**, diagnostics 6
  warnings. Validator adds diagnostic warnings into `gates.warn`
  (validator index.ts:540-541), so UI shows Pass 416 + Warn 6 + Declared
  pairs 416 (sums to 422), verdict "0 fail, 6 warnings to review" with
  subline "over 416 declared pairs", and the failing-pairs disclosure
  (pairs non-pass = 0) is hidden. Warn is diagnostics, not pairs; copy
  and gate arithmetic misstate it. Pre-existing engine semantics, spec
  copy assumed pair-warnings, Dev implemented spec literally.
- Export: 12 adapters probed (css/tailwind/mui/dtcg/json/compose native;
  material/fluent/primer/atlassian/apple/figma mapping — grouping matches
  spec §7.2 lists), phone select with 2 optgroups / desktop radio-card
  grid (real radios), honesty caption, file rows select/Copy/Download
  per file (dtcg 6 files, apple 12 files, others 1), code tray inverted
  light / well dark, Wrap-lines toggle (only added control), tray fade
  scroll-aware, no tray Copy/Download, floating pill gone.
  **Honesty-caption defect**: stripping regex misses `Naming/mapping…`,
  so 5 mapping adapters render "**Naming mapping.** Naming/mapping onto
  another system's vocabulary…" (duplicated prefix).
- Understand: after Export, 4 disclosures all closed, meta counts
  10/8/**6**/5 (content probe: laws 10, systems 8, steps 6, standards 5,
  presets 6), deep-link `#understand-*` opens group (hashchange + mount),
  neutral confidence badges (filled/half/hollow dot + word), comparison
  table desktop / stacked cards phone, standards text-high.
- Copy truthfulness: inspector sets "Copied {hex}" immediately on click
  regardless of clipboard result (`announce=false` suppresses useCopy
  feedback incl. failure) — failed copy still claims success (D-95).
  Export feedback slot: `copyFeedback || exportFeedback` — stale export
  feedback reappears after copy feedback clears.
- Keyboard: disclosures native, adapter radios native arrows, sliders
  native arrows/Home/End. **Gaps**: segmented controls are tab-through
  `aria-pressed` buttons (no arrow-key pattern spec §10.3 expects);
  mode menu has no arrow/Home/End, Esc only when focus is inside menu;
  palette is 96 tab stops (no roving tabindex); harmony 6 tab stops.
- Header behaviour code: hide ≥64 down past 96, reveal ≥24 up, top zone,
  anchor suppress 1.5s (long smooth scrolls can exceed it and hide
  mid-programmatic-scroll), focus-within reveal+lock, menu lock.
  **Jitter logic defect**: `abs(delta)<=4 && accum==0` returns after
  updating `lastY`, so slow scrolls in ≤4px steps never accumulate —
  header never hides/reveals on slow scroll. Scroll-spy
  IntersectionObserver rootMargin −30%/−60%, `aria-current` ✓.
- Extremes by code: forced-colours block present (ButtonText borders,
  Highlight selection/focus, true-colour blocks keep colour + border)
  but wrap-toggle pressed and mode-menu checked missing from Highlight
  list. Reduced-motion replace-map present but gaps: slider thumb
  `scale(1.08)` active, wrap/HC/seed-colour press scale, skip-link `top`
  transition remain. Focus ring 2px/3px HC offset 2, inset on segments
  (contrast defect §2.2), slider ring around whole row not thumb.
  Disabled: opacity .45 + reasons in hints (seed/harmony/temperature/
  energy/undo/copy-code); Redo disabled has no stated reason; Apply-seed
  reason only in hint while not dirty. Text-spacing/200% zoom: min-height
  rows, no ellipsis truncation (census 0), nowrap ×9 (wordmark, nav,
  segmented, chip, file-size…) — rendering NOT TESTED.

## 4. D-ID verdict table (spec §9 claims, same IDs)

Tier from spec. Evidence shorthand: C=census §2.1, G=geometry §1,
M=contrast matrix §2.2, W=wiring §3, S=SSR, B=build/lint/test rerun.
No screenshot evidence exists; user-visible PASS is capped at PARTIAL.

| ID | Designer claim | QA verdict | Tier | Evidence |
|---|---|---|---|---|
| D-01 Hick | Applied | PARTIAL | W | Grouping/optgroups W; 96 palette + 6 harmony tab stops |
| D-02 Fitts/target | Applied | FAIL | B | Targets ≥44 C/G except segmented option 36 (tray padding not clickable) |
| D-04 Doherty | Applied | PARTIAL | W | Instant update by code W; no timing measurement |
| D-06 Von Restorff | Applied | PARTIAL | W | One standout/region by code; strip below first viewport G |
| D-07 Peak-End | Applied | PARTIAL | C | Footer rebuilt W; no live walk |
| D-08 Signifiers | Applied | PARTIAL | W | Legend/inspector W; lock meaning is native title only |
| D-09 Focus | Applied | FAIL | B | Ring on step-8 segment = same colour M; focus/well 2.84 M; slider ring not thumb |
| D-10 Microcopy | Applied | PARTIAL | W | Verdict/honesty W; honesty prefix duplicated ×5, gate-warn copy wrong |
| D-12 Disclosure | Applied | PARTIAL | W | Groups/roles-map W; fade only, no glide |
| D-13 Hierarchy/hero | Applied | PARTIAL | W | De-boxed C; colour hero below fold phone G; no screenshot |
| D-14 Feedback tiers | Applied | PARTIAL | W | Inline reserved W; copy success claimed before result |
| D-15 Direct manipulation | Applied | PARTIAL | W | Live strip/rail W; strip not visible while seeding on short phones G |
| D-16 A11y floor | Applied (design) | FAIL | B | Contrast/boundary/keyboard/menu gaps M/W |
| D-17 Elevation ladder | Applied | PARTIAL | W | Dark ladder mostly; mode menu + KPI/sidebar sunken in dark |
| D-18 Shadow/highlight | Applied | PARTIAL | C | One token/role C; no visual check |
| D-19 Softened text | Not checked | PARTIAL | W | Generated text not pure (probe); root fallback #fff, highlight rgb255; vibration NOT TESTED |
| D-20 One colour one meaning | Applied | PARTIAL | W | Accent census clean C; Warn/Fail gate icons coloured at zero |
| D-21 Contrast pairs | Not checked | FAIL | B | on-accent hover 4.27, text-low/active 4.43 M |
| D-21.1 Never colour alone | Applied | PASS | B | Icon+label census W/C: status, delta sign+words, gamut text, CVD captions |
| D-21.2 Non-text 3:1 | Not checked | FAIL | B | Line-control 1.59–1.78, status lines 1.54–1.61, focus/well 2.84 M |
| D-22 OKLCH tokens | Applied | PASS | W | Hex outside :root = 0 C; aliases only; tsx fallback noted |
| D-22.1 Harmony geometry | Applied | PASS | C | Options propose, Health disposes W; angles never verdict |
| D-22.2 Ramps/roles | Applied | PARTIAL | W | Strip+inspector S/W; no visual |
| D-23 Tray inversion | Applied | PARTIAL | C | Tray pairs 11.83/10.49 M; glare NOT TESTED |
| D-24 Dark re-authored | Applied (design) | PARTIAL | W | Retheme probe 4×4 §2.3; no visual vibration check |
| D-25 Wrapping | Applied | PARTIAL | C | Balance/pretty C; KPI value overflow G |
| D-26 Type/spacing | Applied | PARTIAL | W | Type census exact C; spacing −12/6 off-scale, margin-owned space |
| D-27 Proximity | Applied | PARTIAL | W | Ratios mostly; Understand lede→disclosure no gap, chroma hint breaks slider rhythm |
| D-28 One hero | Applied | PARTIAL | W | Heroes named; gate count 28 > H2 23 by design, first-viewport hero absent G |
| D-30 Box-in-box ≤2 | Applied | PARTIAL | W | Sections de-boxed; preview frame>KPI/alert/chip nesting remains |
| D-31 Dividers | Applied | PARTIAL | C | Above eyebrow ✓; dividers full-bleed, not inset to text edge (file/table/law rows) |
| D-32 One signal/state | Applied | PARTIAL | W | Selection census W; gate counts double-count diagnostics |
| D-33 Radius | Deviation | PARTIAL | C | Census C; gate 18 at 640 (139px card), inspector 18 phone |
| D-34 Card recipe | Applied | PARTIAL | C | One resting/raised recipe mostly; dark exceptions §2.3 |
| D-35 Alignment | Applied | PARTIAL | C | Gutter edge; disclosure summary −12 breaks edge; no edge screenshot |
| D-36 Tabular numbers | Applied | PARTIAL | C | Tabular on counts/hex/KPI/gates C; verdict numerals not tabular; font tnum NOT TESTED |
| D-42 Navigation | Applied | PARTIAL | W | Nav neutral + active W; mode placement/overflow defects G |
| D-43 Hover/touch ban | Applied | PARTIAL | W | Hover fine-pointer only C; lock tooltip native, no touch equivalent |
| D-44 Cut-off says more | Applied | PARTIAL | C | Nav/tray fade scroll-aware W; preview nav static fade; table wraps no fade |
| D-47 Sticky action | Deviation | FAIL | W | Deviation premise false: Randomize ≈916px down at 360×667 G |
| D-48 One primary/view | Applied | PARTIAL | W | Randomize sole Create primary; skip-link/mini/preview solids also accent |
| D-67 States matrix | Applied | PARTIAL | W | Matrix mostly W; forced/reduced/menu gaps §3 |
| D-69 Disabled reason | Applied | PARTIAL | W | Reasons in hints; Redo reason absent |
| D-72 Reserved space | Applied | PARTIAL | W | Feedback/hint/inspector reserved; seed error + wrapping hints shift layout |
| D-73 Press first frame | Applied | PARTIAL | C | Scale .98 on pointer-down by CSS; frame timing NOT TESTED |
| D-76 Easing tokens | Applied | PASS | C | Exactly 3 cubic-bezier tokens C, no hard-coded curves |
| D-77 Durations | Applied | PARTIAL | C | Token durations C; crossfade timeout 240≠200, feedback uses exit duration to enter |
| D-79 Reduced motion | Applied | FAIL | B | Map present; thumb/wrap/HC/seed scale + skip-link movement remain |
| D-80 Spatial continuity | Applied | PARTIAL | C | Segmented glide W; disclosure/menu no glide/origin continuity |
| D-81 Hover/springs | Applied | PARTIAL | C | Hover 140ms fine-only C; preset translate −1, thumb scale 1.08 |
| D-82 Dashboard verdict | Applied | FAIL | W | Verdict present but warn semantics/arithmetic wrong §3 |
| D-83 Density tiers | Applied | PARTIAL | W | Comfortable default; dense segmented 36 hit (see D-02) |
| D-84 Status/badge diet | Applied | PARTIAL | W | Diet done; gate icons coloured at zero, Pass icon green |
| D-85 Icons | Applied | PARTIAL | C | 14/16/20 sizes, stroke 1.75 everywhere (spec inline 1.5) |
| D-86 Glass | Applied | PASS | C | No backdrop-filter/glass anywhere C; header solid |
| D-87 Viewport/safe-area | Applied | PARTIAL | C | svh + scrollbar-gutter C; header safe-area padding squeezes fixed 104/64 height |
| D-88 No duplicates | Applied | PARTIAL | B | One home each W; preview/mini solids are labelled samples; header placement defect |
| D-90 Competitor compare | Applied | PASS | W | Mechanisms adopted/rejected with reasons; no copied assets found |
| D-95 No fake status | Applied | FAIL | B | "Copied" claimed on failure; gate warn mislabelled as pairs |
| D-97 Row actions | Applied | PARTIAL | C | File 2 / inspector 1 / diagnostic 1 W |
| D-98 Squint/proportion | Applied (design) | NOT TESTED | W | No thumbnail/screenshot possible in VM |
| D-100 Table vs cards | Applied | PARTIAL | W | Transform W; KPI overflow, CVD cell squeeze G |
| D-101 Slider/picker | Applied | PARTIAL | W | Anatomy/number/keyboard W; focus ring row not thumb, reduced-motion scale |
| D-102 Menu behaviour | Applied | PARTIAL | C | Esc/final-pick/focus-return W; no arrows, Esc dead from trigger |
| D-103 Truthful preview | Applied | PARTIAL | B | Live strip/sample labelled W; preset ramp ignores locks, may differ from applied result |
| D-104 Undo/destructive | Applied | PARTIAL | W | Undo/reset W; live-commit history edge, Ctrl+Z hijack in number inputs |
| D-105 Headers | Applied | FAIL | W | Phone grid placement, desktop 900 overflow, slow-scroll jitter, anchor dead gap G/W |
| D-108 Accordion | Applied | PARTIAL | C | Chevron 200ms; content fade only, siblings jump |
| D-110 Truncation | Applied | FAIL | W | Hex/filename wrap ✓; KPI value overflows card, wordmark nowrap in overflowing header G |
| D-115 Anti-slop | Applied | PARTIAL | W | No gradient/bento/glass; duplicated CSS block remains |
| D-116 Responsive collapse | Applied | FAIL | W | 900 header overflow, KPI/CVD squeeze, first viewport G |
| D-119 Chunking | Applied | PARTIAL | C | One decision/group; Understand double lede |
| D-125 Consistency | Deviation | PARTIAL | W | One-round migration complete W; internal inconsistencies §5-6 |
| D-126 Condition/conflict | Applied | PASS | W | Axes + condition sentences + conflict winners in spec |
| D-127 Token architecture | Applied (design) | PARTIAL | W | Aliases in CSS not systemVars; components also bind text/status vars directly; accent-line unused |
| D-128 Semantics/keyboard | Applied (design) | FAIL | B | No segmented/menu arrows, 96 tab stops, menu pattern incomplete |
| D-130 Reflow/zoom | Applied (design) | FAIL | B | 900 overflow + KPI 320/360 G; 200%/text-spacing rendering NOT TESTED |
| D-131 Environment | Applied | PARTIAL | W | Forced/reduced/contrast blocks present with gaps §3 |
| D-132 Gesture alternatives | Applied | PARTIAL | W | Drag+number/keyboard, tap+button W; strip keyboard burden |
| D-135 Value before setup | Applied | FAIL | W | No colour strip/Randomize in 360×667 first viewport G |
| D-137 Debt pruning | Applied | PARTIAL | C | Delete list 0 C; duplicated ramp rules + duplicate status rule |
| D-139 Component anatomy | Applied | PARTIAL | C | State layers mostly; gaps §3 |
| D-140 Performance | Not checked | NOT TESTED | W | Bundle 46.53kB CSS recorded; INP/CLS unmeasured, no browser |
| D-142 Help at doubt | Applied | PARTIAL | C | Legend/explainer/roles-map W; lock help tooltip-only |

Coverage: applicable 84; verified (PASS+FAIL+PARTIAL) 82; **coverage
82/84 = 97.6%**. PASS 7, FAIL 15, PARTIAL 60, NOT TESTED 2 (D-98, D-140),
BLOCKED 0, N/A: spec §9 N/A list accepted as written (D-89, D-91–94,
D-96, D-49/51/52/53/54–66/68/70/71/74/75/78/99/106/107/109/111–114/
117/118/120–124/129/133/134/136/138/141, pointers D-03/D-29/D-37–41/
45/46) — excluded from denominator.

Consistency: external PARTIAL (category grammar followed; header/mode
placement breaks it at phone/900), internal — visual PARTIAL (one radius/
type/selection family, gate-icon and dark-elevation exceptions),
functional PARTIAL (segmented/chips/toggles consistent; menu/segmented
keyboard patterns absent), terminology PARTIAL (Lock/Pin/Reproduce named
together; "warnings" misnames diagnostics), platform PARTIAL (native
select/colour/range retained; menu pattern non-native-incomplete), data
FAIL (gate arithmetic), structural PARTIAL (one home per control),
temporal PARTIAL (relocations complete in one round), voice PARTIAL
(outcome labels; honesty duplication).

Conflicts: spec §9.2 winners accepted (rulebook > research values,
contrast > accent, target floor > density, hide-phone/never-hide-desktop,
dark well tray, disclose-not-delete). QA adds: D-21.2 boundary 3:1 vs
Radix step-7 role — rulebook wins, implementation fails; D-47 deviation
premise vs measured first viewport — measurement wins, deviation void.

Deviations (designer register): D-33 radius-by-width — PARTIAL (gate
breakpoint wrong, inspector not tiered); D-47 no sticky bar — **void**,
premise measured false; D-125 relocations — accepted, complete;
D-26/D-33 research values rejected — accepted.
Debt: repaid — delete list, button sprawl, off-scale type; added —
duplicated ramp CSS, header placement/overflow, gate-copy semantics;
open by tier — Blocker 9 IDs, Warning 6 FAIL IDs + PARTIALs, Craft
PARTIALs; oldest = this round (2026-12-24). Carried gaps: D-19/D-21/
D-21.2/D-140 designer Not-checked now measured (D-21/D-21.2 FAIL,
D-19 PARTIAL, D-140 NOT TESTED); no old PASS reused.

## 5. Dev-declared deviations — QA verdict each

1. **First phone viewport** — CONFIRMED, worse than declared. Not only
   Randomize: live strip bottom ≈844 and seed bottom ≈704 at 360×667;
   first viewport is header+intro+section head. FAIL D-47/D-135/D-116.
2. **Disclosure animation fade-only** — CONFIRMED. PARTIAL D-108/D-80;
   end states correct, siblings jump. Warning, needs owner acceptance.
3. **Slider number 76×44** — ACCEPTED, better than spec (hit = visual);
   label row becomes 44 tall, geometry still fits. PASS on this point.
4. **Understand "6 steps"** — ACCEPTED, truth over spec typo (content
   probe steps=6). PASS.
5. **Preview nav static fade / tray scroll-aware** — CONFIRMED PARTIAL
   D-44; static mask can fade a fully-visible last item at widths where
   nav fits inside preview (≥~640 phone-frame widths).
6. **Gate Pass icon green** — PARTIAL D-20/D-84, and undeclared extension:
   Warn/Fail icons are also always coloured, including at zero — spec
   required neutral zero. Card tints are correctly conditional.
7. **Preset ramps from defaults+preset** — PARTIAL D-103; ramp is real
   engine output but ignores current locks, so with locks set the ramp
   can promise colours Apply will not produce.
8. **Segmented dense tier ≥900 fine-pointer** — FAIL D-02/D-83 as
   implemented: option hit is 36; tray padding zone is not clickable.
   Mode compact segmented is 36 even on coarse pointers.
9. **Native `title` lock tooltip** — PARTIAL D-43/D-08; no 350ms custom
   tooltip, no touch/keyboard equivalent beyond aria-label + explainer.

Undeclared deviations found by QA: phone header grid placement; desktop
header overflow at 900–1090; gate warn semantics/arithmetic; gate icons
at zero; honesty prefix duplication ×5; copy-success before result;
segmented/menu arrow keys absent; HC hairline resolving to strong;
mode-menu/KPI dark sunken; duplicated ramp CSS; CSS bundle size
misreported (46.53 vs 45.53 kB); `border-left` grep claim inaccurate.

## 6. Defect list ranked

### Blocker (stops release)

1. **Phone mode button placed in implicit grid row below 104px header**
   (App.tsx DOM order + styles.css `.header-inner` grid, no placement on
   `.mode-menu-wrap`). Mode control — canonical home — is displaced over
   page content on every phone. D-105/D-42/D-88.
2. **Desktop header overflows its 900px breakpoint** (min-content
   ≈1090px, nowrap items, styles.css `@media(min-width:900px)` header).
   Mode/HC controls clipped at 900–1090. D-116/D-130/D-105.
3. **Interactive boundary contrast 1.59–1.78:1** (neutral step 7 on
   page/card/well, matrix §2.2) vs D-21.2 3:1; status lines 1.54–1.61.
   Inputs identified by border alone fail non-text contrast.
4. **Focus ring invisible on primary step-8 segment** (ring colour =
   segment colour, ratio 1.00; preview.tsx segment + styles.css
   `.ramp-segment:focus-visible`) and 2.84:1 on wells. D-09/D-16.
5. **Text contrast failures**: on-accent/solid-hover 4.27:1 (pink seed),
   text-low/surface-active 4.43:1 vs 4.5:1. D-21.
6. **Segmented hit area 36px** (styles.css:423,425-428) vs 44 floor;
   mode segmented 36 on coarse pointers too. D-02.
7. **Keyboard patterns absent**: segmented/menu arrows, menu Esc from
   trigger, 96 palette tab stops. D-128/D-16.
8. **Reduced-motion gaps**: slider thumb scale, wrap/HC/seed press
   scale, skip-link movement remain. D-79 (Blocker tier).
9. **Fake/mislabelled status**: "Copied" on clipboard failure; gate
   Warn = diagnostics presented as pair warnings, 416+6≠416. D-95/D-82.

### Warning (proceeds only with owner/lead note + date)

10. First viewport 360×667 has no strip/Randomize (cumulative ≈844/916);
    D-47 deviation premise void. D-135/D-116.
11. KPI value overflows card at 360 (content 69px, value ≈78–91px);
    CVD cell 44px/34px at 360/320 with wrapping hex. D-110/D-100.
12. Header hide slow-scroll jitter defect; anchor suppress 1.5s vs long
    smooth scroll; anchored heading dead gap ≈80px phone. D-105.
13. Gate Warn/Fail icons coloured at zero. D-20/D-84.
14. Honesty caption duplicated prefix on 5 mapping adapters. D-10.
15. Dark elevation exceptions: mode menu step-1, KPI/sidebar sunken in
    well frame; HC hairline = strong not control. D-17/D-34.
16. Disclosure fade-only (Dev deviation 2), preset ramp ignores locks
    (deviation 7), native-title tooltip (deviation 9). D-108/D-103/D-43.
17. Ctrl/Cmd+Z hijacked in number/range inputs; live-commit undo base
    edge. D-104.
18. Safe-area padding squeezes fixed header height (104/64 border-box).
    D-87. Forced-colours Highlight missing wrap-toggle/menu-checked.
    D-131.

### Craft (polish backlog)

19. Duplicated ramp edge-border CSS block; duplicate `.standard-status`.
20. Disclosure summary `margin-inline:-12px` breaks start edge; dividers
    full-bleed not inset to text edge. D-35/D-31.
21. Gate radius 18 from 640px (139px card); inspector 18 phone. D-33.
22. Icon stroke 1.75 everywhere vs spec 1.5 inline; verdict numerals not
    tabular; Understand double lede with no gap to first disclosure.
23. Crossfade timeout 240ms vs 200ms token; inspector feedback uses
    exit duration to enter; stale export feedback reappears.
24. Dev report inaccuracies: CSS 45.53→46.53 kB, `border-left` grep,
    spacing census omissions. Evidence hygiene, not user-facing.

## 7. What is genuinely good (verified, not assumed)

Type/weight/radius/easing censuses exact; delete list zero; accent
discipline; de-boxed sections; strip+inspector replacing 96 cards
(SSR 96 segments, 8 inspectors); verdict-first Health structure;
Understand relocated + disclosed with neutral badges; grouped export
picker + inverted/well tray + wrap toggle; retheme via generated vars
only (hex outside `:root` = 0); preserved inventory complete;
build/lint/tests green 98/98. None of this overrides the Blocker FAILs.

## 8. Required before re-verdict

Fix Blockers 1–9, then QA re-verification with new evidence (max three
fix–verify loops, §7): live screenshots 360/390/1200 × light/dark/HC
(header row 1, first viewport, strips, verdict, tray), squint thumbnails
(D-98), keyboard walk (header reveal, segmented/menu arrows, strip
focus+Enter, disclosures, radio cards), extremes (320, 200% zoom,
text-spacing, forced colours, reduced motion, coarse pointer),
contrast matrix re-run incl. boundary/focus/hover pairs, INP/CLS
(D-140), Founder live test. Until then: **Overall FAIL, coverage
82/84, NOT TESTED D-98 + D-140 + all screenshot/live-render evidence.**

---

## 9. Re-verdict after Dev fix round (Quinn, 2026-12-24)

Scope: Dev fix-round section of `dev-report.md` (blockers 1–9 + key
warnings), current `apps/studio/src/*` re-audited independently. QA
fixed nothing, deployed nothing. Sections 0–8 above are the original
FAIL and stand as history; this section supersedes the overall verdict.

### 9.0 Methods and evidence ceiling (unchanged, plain)

- **No browser in VM** (rechecked this round by the same absence):
  screenshots 360/390/1200 × light/dark/HC, squint thumbnails, live
  keyboard walk, scroll behaviour, forced-colours / reduced-motion /
  200%-zoom rendering: **NOT TESTED**. User-visible verdicts are capped
  at PARTIAL; PASS is only for census/code/arithmetic-provable claims.
- **Own contrast probe** (new script, built solver, unrounded WCAG):
  comparability set 4 seeds (`#2563eb #e84393 #f59e0b #0e7c7b`) × 4
  modes, plus stress set 8 seeds (`#ffff00 #00ff00 #808080 #000000
  #ffffff #ff0000 #7c3aed oklch(0.85 0.18 95)`) × 4 modes. Pairs were
  then filtered to pairs the CSS actually consumes (see §9.2 notes on
  unconsumed pairs my probe initially flagged).
- **SSR render** (`tsx` + `react-dom/server`): 114,865 chars,
  `data-mode="light"`, 96 ramp segments, 6 preset cards, 12 adapter
  options in 2 optgroups, mode-menu geometry (not wide header),
  tabindex census §9.1 blocker 7, gate text §9.1 blocker 9.
- **Build/lint/tests rerun (exact)**: `npm run build` exit 0, vite 35
  modules, studio CSS **48.85 kB / gzip 8.54 kB** (matches Dev fix
  round, corrects round-1 report); `npm run lint` exit 0 (typecheck +
  `lint-gate: clean`); `npm test` exit 0, **7 files, 98/98 tests**,
  incl. 1,000-seed property run 0 violations.
- **Censuses** over current `styles.css`/tsx (denominators inline),
  **geometry arithmetic** from CSS rules + copy lengths (§9.1),
  **code inspection** for keyboard/clipboard/gate paths.

**Overall re-verdict: PARTIAL** — zero Blocker FAILs remain on code
evidence, so the §7 release gate (zero Blocker FAILs) is met *as far
as code evidence can show*. It is not a visual PASS: every
user-visible claim is capped PARTIAL until live screenshots/keyboard/
extremes and the Founder live test exist. Coverage unchanged
**82/84 = 97.6%** (D-98, D-140 NOT TESTED).

### 9.1 Per-blocker re-verdict (original §6 blockers 1–9)

**1. Phone header grid placement — PASS (code-provable).**
Explicit placement now in CSS: base `.brand` r1c1, `.mode-menu-wrap`
r1c2, `.section-nav` r2 `1/-1`; ≥640 columns `auto minmax(0,1fr) auto`
with brand/seed-chip/mode at r1 c1/c2/c3. No auto-placed item remains
in the header, so no implicit third row is possible. Arithmetic:
360 inner 328, brand ≈165 (28 mark + 8 gap + ≈129 wordmark at 13/600)
+ column-gap 8 + mode button ≈92 ("Light") to ≈110 ("Light HC") =
265–283 ≤ 328. 640 inner 592: brand ≈165 + chip ≤136 (40 ramp + 8 +
88 capped mono) + mode ≈110 + gaps 16 = 427 ≤ 592. 900 inner 836 and
1024 inner 960 use the same two-row grid (427 ≪ both). 320 inner 288
with "Light HC" ≈283 — fits by ≈5px on my text-width estimate; font
variance could wrap the button label inside its 56px row (no clip
path found), ranked as a warning below. Header height is now
`104px + safe-area-inset-top` with matching main padding and
scroll-padding, so safe area no longer squeezes the 56+48 rows.

**2. Desktop header overflow — PASS (arithmetic).**
One-row header moved to ≥1100 in both CSS and JS (`isWideHeader`
matchMedia 1100; hide-on-scroll and scroll-padding switch at the same
width; Create rail `top:128` below 1100, `88` above). Min-content
re-estimate: brand ≈165 + nav ≈347 (31 label chars + 5×24 padding +
16 gaps) + chip ≤136 + segmented ≈184 + HC ≈120 + flex gaps 36 +
mode internal gap 8 = ≈996 content + 48 padding = ≈1044 ≤ 1100
(slack ≈56; even Dev's more conservative ≈1059 leaves ≈41). At 1200
the 1200 max-width caps content at 1152, slack ≥93. At 900/1024 the
two-row header renders instead — nothing clips, at the cost of the
spec's 900 one-row breakpoint (Dev's stated deviation; the spec
breakpoint was itself the defect, accepted). Seed-chip mono is capped
88px ellipsis, so a long `oklch()` seed cannot re-break the row; the
full seed remains in the Create field (chip is aria-hidden display).

**3. Boundary contrast — PASS (probe).**
Var mapping verified in `systemVars()`: `--border` neutral 8,
`--border-strong` neutral 9, status `--{family}-border` step 10,
`--primary-border` primary 9. Own probe worst cases (4 seeds × 4
modes, unrounded; stress set identical or better on every line):
line-control N8 vs page/card/well **3.263 / 3.190 / 3.045** ≥3;
line-strong N9 vs N1–N5 worst **3.513** (vs active) ≥3; status line
step 10 vs status bg worst **3.418** (success, `#f59e0b` light), vs
page 3.826, vs well 3.395, vs card 3.624 ≥3. HC recipe now direct
(hairline = `--border` N8, control = `--border-strong` N9, no
self-chain; hairline vs page 3.263). Decorative hairline N6 vs page
1.343 recorded, not a failure. Residuals ranked below: secondary
button `:active` border N8 against its own active fill N5 is 2.581
light / 2.717 dark (against the surrounding page/card/well it stays
≥3.045, which is what identifies the component); slider filled track
P9 vs unfilled N5 is 2.550 (value also carried by thumb + number).
My probe's N8-vs-N4 2.813 is **not consumed**: every hover state that
paints N4 also switches the border to line-strong or transparent.

**4. Focus ring — PARTIAL.**
`--focus` is now primary 11: probe worst vs neutral 1–5 is **4.302**
(vs active; 5.734/5.430/5.088/4.689 vs page/card/well/hover), vs tint
5.094, vs tint-hover 4.709 — all ≥3, plus a page halo. Ramp segments
use a dual inset ring (3px page + 6px text-high); stronger band vs
every one of the 96 segments, all families/modes/seeds: worst
**3.439** (`#2563eb` light neutral 8), including primary step 8 where
the old ring was the same colour (P11-vs-P8 alone is still 1.723,
but that pair is no longer the segment indicator). Selected ring is
the same dual family. Code-tray wrap toggle flips outline to page on
the inverted light tray (page vs text-high 11.828) and keeps focus
ring on the dark well tray. **Why not PASS:** (a) cascade defect —
`.ramp-segment:hover` (hover media block, later in file, equal
specificity) overrides `.ramp-segment:focus-visible` box-shadow, so a
focused *and* hovered unselected segment shows the hover ring
(max(N9,N1) vs segment worst **2.531**, `#e84393` light accent 7)
instead of the dual focus ring; visible, but below 3:1 in that
combination. (b) Slider focus ring still outlines the whole 44px row,
not the thumb. (c) No live focus walk exists.

**5. Text contrast — PASS (probe).**
`--on-primary-hover` = step-10 `onHex`, applied on hover *and*
active: worst **4.537** (`#2563eb` dark; was 4.27), resting pair
4.888. Nav `:active` text is now text-high on surface-active:
**8.875** (was 4.43). Every other consumed text pair ≥4.5 in both
seed sets, worst cases: danger-text vs active 4.629, accent-text vs
tint-hover 4.709, text-low vs tint-hover 4.764 (adapter-kind on
checked+hover card), text-low vs hover 4.823, status-text vs status
bg 4.953–5.419, text-low vs well 5.233, gate label text-low vs
status tint 5.180, tray pairs 11.828 light / 10.494 dark, tray
file-size at opacity .75 composited 7.459 light / 5.135 dark.
My probe's text-low-vs-N5 4.425 is **not consumed** after the nav
fix: surface-active now only sits under text-high (nav/secondary/
ghost) and danger-text (Reset ghost), both probed above.

**6. Segmented hit area — PASS (census).**
`.segmented-option` `min-height:44` unconditionally; the 36px dense
and compact rules are gone (36px census in CSS: only field-head,
lock/pin/wrap visual, harmony-hint reserve, line-height — no
segmented rule). `::after{inset:-4px 0}` makes the tray padding zone
clickable, tray 52 tall. Full hit census: primary 48, seed row 56,
standard/nav/chip/file/disclosure-summary 44, harmony 48, preset
≥44, mode row 48, adapter 56, slider row 44, lock/pin/wrap 36 visual
+ `::after` inset −4 = 44 hit, ramp segment 56/64 tall × ≥48 wide
(320: 48.0, 360: 54.7). No sub-44 hit area found in the census.

**7. Keyboard patterns — PARTIAL.**
Code + SSR evidence: segmented (temperature/gamut) roving tabindex
with Arrow/Home/End move+select (wrap-around), mode segmented
arrows/Home/End, harmony chips roving (1 tab stop, arrows incl.
±columns by width, Home/End), palette one tab stop per family
(Left/Right ±1, Up/Down ±6, Home/End, focus selects, Enter/Space
native copy), mode menu Esc from trigger *and* inside (closes +
refocuses trigger), ArrowUp/Down/Home/End across rows, rows
`tabIndex=-1`, blur-outside and outside-click close, final pick
closes + refocuses. SSR tabindex census: `tabindex="0"` ×12 =
palette 8 + harmony 1 + temperature 1 + gamut 1 + code tray 1;
`tabindex="-1"` ×97 = palette 88 + harmony 5 + temperature 2 +
gamut 1 + verdict 1. The 96-stop palette and 6-stop harmony are gone.
**Why not PASS:** no live keyboard walk; palette ArrowDown is +6
even on desktop where the strip is 12×1 (spatial mismatch, still
moves predictably); menu `autoFocus` moves focus to the checked row
on mouse open too; segmented uses `aria-pressed` buttons with a
radio-group keyboard pattern (semantics/pattern mix, honestly
labelled but not native radio).

**8. Reduced motion — PASS (census).**
Every `scale(` rule (11 declarations: nav, HC, btn, lock/pin/wrap,
seed colour, slider thumb 1.08, harmony, preset ×2, preview-nav,
adapter) plus preset hover `translateY(-1px)` has a
`transform:none` counterpart in the reduced-motion block. Every
movement transition is mapped: header transform none, segmented
thumb none, skip-link `top` none, chevron rotate transition none,
ramp filter none, segmented-option/mode-row none, mode crossfade
none, slider thumb (webkit) none; all three keyframe animations
(menu-enter, feedback-enter, disclosure-enter) are `animation:none`.
Remaining transitions under reduced motion are colour-only 140ms
fades (input/select/seed border, file-row and summary backgrounds,
btn-family background/color) — inside the spec replace-map's
"movement → ≤140ms fade or instant" tier; mode colour crossfade is
off. Rendering itself NOT TESTED.

**9. Fake/mislabelled status — PASS (code + probe).**
`useCopy` returns `Promise<boolean>`, true only on clipboard success
(async API or `execCommand` fallback result); inspector sets
"Copied {hex}" only on true, else danger icon + "Copy failed —
{hex} is shown above, copy it manually". Export copy feedback is
likewise success/failure-worded. Gate arithmetic: pair counts are
derived from `pairs` by status; own probe of the default config —
raw engine gates `{pass:416, warn:6, fail:0}`, pairs 416 all pass,
diagnostics 6 warnings with non-`pair.` ids (5 CVD + 1 collision),
so UI derives **416 pass + 0 warn + 0 fail = 416 declared**, labels
"Pairs pass/warn/fail", verdict "Safe to ship — 0 fail, 6 warnings
to review" with subline counting diagnostics separately (6 warnings,
0 errors). SSR confirms the rendered counts and verdict text.
416 coherence holds; warn can no longer masquerade as pair warnings.
Stale-feedback paths closed: copy call sites clear the export slot,
apply-code clears the copy slot. Residuals: clipboard fallback
textarea steals then drops focus (keyboard place lost on that path);
inspector copy-message timer is not cleared between copies (a second
message can be cut short; message hex can go stale if the user
reselects before it clears). Craft tier, below.

### 9.2 Key warnings re-verdict (original §6 items 10–24)

- **10 First viewport — PARTIAL, arithmetic now inside, marginal.**
  Own cumulative at 360×667: header reserve 104 + intro 132 (pad 16,
  eyebrow 16, H1 2 lines 56, lede 2 lines 36, gaps 8) + Create margin
  16 + section head 104 (eyebrow 16, H2 28, lede 2 lines 36, gaps 8,
  margin 16) + seed field **144** (head 36 + row 56 + hint **2 lines**
  36 + gaps 16; Dev's ≈126 assumed a 1-line hint — the 75-char hint
  cannot fit one 328px line at 13px) + gap 16 + live strip 82
  (ramp 32 + solids 16 + caption 18 + gaps 16) + gap 16 + Randomize
  48 = **≈662 ≤ 667**, slack ≈5px on estimates. Strip and Randomize
  are in the first viewport by arithmetic (was ≈844/916); font-metric
  variance can eat the slack, so D-47's deviation premise is
  *conditionally* restored pending live confirmation. 390×844 is
  comfortable.
- **11 KPI/CVD — fixed at 360, tight at 320.** KPI card 360:
  (328 − 24 preview padding − 16 gaps)/3 = 96, content 80 after
  padding 8×2; `$48,210` at 19px tabular ≈68–73 fits. KPI label/delta
  wrap to 2 lines at 360 (no overflow, cards grow together). At 320
  content ≈66.7 vs value ≈70 — tight, possible overflow. CVD cell
  360: (328 − 24 matrix padding − 64 label − 16 gaps)/4 = **56**
  (was 44); 320: 46, Original hex wraps inside it.
- **12 Header behaviour — code-fixed.** Jitter dead-zone removed
  (every delta accumulates; hide ≥64 down past 96, reveal ≥24 up),
  anchor suppress 1.5s → 2.5s, anchor dead gap gone (sections use
  margin; scroll-padding = exact header height; head padding 24 is
  the breathing room). Live scroll NOT TESTED.
- **13 Gate icons — fixed.** Warn/fail icons coloured only when
  count > 0, tints conditional, Pairs icon grey. Pass icon stays
  success-green when pass > 0 (Dev deviation 6, accepted).
- **14 Honesty caption — fixed.** Own probe over all 12 adapters:
  6 native + 6 mapping captions, no duplicated prefix anywhere.
- **15 Dark elevation / HC — fixed.** Dark mode menu = well + inset
  highlight; dark KPI/sidebar = surface-hover (4) inside well frame
  (3), no longer sunken; HC hairline/control direct (blocker 3).
  Residual: `prefers-contrast: more` steps hairline + 3px focus but
  not the control boundary (HC *mode* does both).
- **16 Unchanged warnings stand:** disclosure fade-only (no height
  glide), preset ramp ignores locks, native `title` lock/pin tooltip
  with no touch/keyboard equivalent beyond aria-label + explainer.
- **17 Ctrl/Cmd+Z — fixed.** Excluded in every `INPUT` (incl.
  number/range), textarea, select, contentEditable.
- **18 Safe-area / forced colours — fixed.** Header/main/scroll-
  padding all carry `+ safe-area-inset-top`; forced-colours Highlight
  list now includes wrap-toggle pressed and mode-menu checked.
- **19–23 Craft — mostly repaid.** Duplicated ramp edge block and
  duplicate `.standard-status` deleted (1 occurrence each now);
  disclosure summary −12px margin gone (spacing census: only
  2/4/8/12/16/24/32/48/64 + geometry 104/−10); gate radius 18 only
  ≥900 (640 card 139 wide now radius 12), inspector 12 phone / 18
  desktop; verdict numerals tabular; Understand lede gap 16;
  crossfade timeout 200 = token; inspector feedback enters at
  component duration. Remaining: icon stroke 1.75 everywhere vs spec
  1.5 inline; dividers still full-bleed, not inset to text edge;
  preview-nav static fade; `--accent-line` still defined, unused.
- **24 Evidence hygiene — corrected.** CSS size now reported and
  measured identically (48.85 kB); delete-list/duplicate censuses
  re-verified clean this round (hex outside `:root` = 0,
  `!important` 0, `transition:all` 0, exactly 3 easing tokens,
  font sizes only 11/13/16/19/23/28/33, weights only 400/500/600).

### 9.3 Updated D-ID verdicts (only IDs whose verdict changed)

All other §4 verdicts stand unchanged. PASS is census/code/probe-
provable only; everything user-visible remains capped PARTIAL.

| ID | Was | Now | Tier | Evidence |
|---|---|---|---|---|
| D-02 Fitts/target | FAIL | PASS | B | Hit census blocker 6; segmented 44 + tray zone |
| D-09 Focus | FAIL | PARTIAL | B | Ring ≥4.302, dual segment ≥3.439; hover-overrides-focus 2.531, slider row ring |
| D-16 A11y floor | FAIL | PARTIAL | B | Contrast/keyboard fixed on code; residuals §9.4, no live walk |
| D-21 Contrast pairs | FAIL | PASS | B | Probe blocker 5; worst consumed 4.537 |
| D-21.2 Non-text 3:1 | FAIL | PARTIAL | B | Boundary/status/focus ≥3.045; active-border/slider-fill/gamut-marker residuals |
| D-47 Sticky action | FAIL | PARTIAL | W | First viewport ≈662/667 arithmetic, ≈5px slack, live confirm owed |
| D-79 Reduced motion | FAIL | PASS | B | Scale/transition/animation census blocker 8 |
| D-82 Dashboard verdict | FAIL | PARTIAL | W | 416 coherence + diagnostics separate; verdict total vs card warn needs subline |
| D-95 No fake status | FAIL | PASS | B | Clipboard boolean + gate honesty blocker 9 |
| D-105 Headers | FAIL | PARTIAL | W | Placement/1100/jitter/anchor code-fixed; scroll untested live |
| D-110 Truncation | FAIL | PARTIAL | W | KPI fits 360; 320 KPI + Light-HC header tight; chip ellipsis deliberate |
| D-116 Responsive collapse | FAIL | PARTIAL | W | Arithmetic 320/360/640/900/1024/1100/1200; rendering NOT TESTED |
| D-128 Semantics/keyboard | FAIL | PARTIAL | B | Roving/Esc/arrows + SSR tabindex 12/97; pattern residuals blocker 7 |
| D-130 Reflow/zoom | FAIL | PARTIAL | B | 900 overflow gone; 200%/text-spacing rendering NOT TESTED |
| D-135 Value before setup | FAIL | PARTIAL | W | Strip + Randomize in first viewport by arithmetic only |

Coverage: applicable 84; verified 82; **82/84 = 97.6%**.
**PASS 11** (was 7: +D-02, D-21, D-79, D-95), **FAIL 0** (was 15),
**PARTIAL 71**, NOT TESTED 2 (D-98 squint, D-140 performance),
BLOCKED 0, N/A list unchanged from §4.

Consistency update: data consistency FAIL → PARTIAL (gate arithmetic
coherent, verdict/subline split remains); external/internal/
functional/terminology/platform/structural/temporal/voice remain
PARTIAL for the §4 reasons minus the fixed defects (header placement,
menu/segmented keyboard, gate icons, dark elevation, honesty copy).
Conflicts: D-21.2-vs-Radix-step-7 resolved in implementation (steps
8/9/10 consumed); D-47 deviation premise conditionally restored by
measurement, live confirmation owed; spec 900 one-row header vs
min-content — measurement wins, 1100 accepted as deviation.
Debt: repaid — header placement/overflow, boundary/focus/text
contrast, segmented hit, keyboard patterns, reduced-motion gaps,
fake status, gate semantics, honesty prefix, dark sunken surfaces,
HC chain, jitter, anchor gap, duplicated CSS, −12 margin, radius
tiers. Added — hover-overrides-focus cascade, marginal first-
viewport slack. Open by tier — Blocker: 0 FAIL, 5 PARTIAL (D-09,
D-16, D-21.2, D-128, D-130); Warning: PARTIALs incl. disclosure
glide, preset-locks, tooltip, preview-nav fade; Craft: §9.4.

### 9.4 Remaining defects ranked

**Blocker: none.** Release gate met on code evidence; visual pass
still requires the live evidence in §9.5.

**Warning (proceeds only with owner/lead note + date):**

1. Segment hover ring overrides focus ring (cascade order, equal
   specificity): focused+hovered unselected segment indicator
   2.531:1 < 3:1. D-09/D-21.2.
2. First-viewport slack ≈5px by arithmetic at 360×667 (seed hint is
   2 lines, not Dev's assumed 1); Randomize could sit at/below the
   fold under real font metrics. D-47/D-135.
3. Disclosure height glide absent (fade only, siblings jump);
   preset ramp ignores locks (can promise colours Apply won't
   produce); lock/pin help is native `title` only. D-108/D-103/D-43.
4. Preview sidebar nav static fade can fade a fully-visible last
   item. D-44.
5. 320px tight spots: KPI value ≈70px vs ≈66.7px content; header
   brand + "Light HC" button ≈283 vs 288 inner. D-110/D-116.
6. Non-text residuals: slider filled-vs-track 2.550, gamut marker
   vs some segments ≈1.94 (inspector text + aria carry the fact),
   secondary `:active` border vs own fill 2.581. D-21.2.
7. Keyboard pattern residuals: menu autoFocus on mouse open,
   palette ArrowDown +6 on 12×1 desktop strip, segmented
   aria-pressed + radio-pattern mix, slider focus ring on row not
   thumb. D-128/D-101.
8. `prefers-contrast: more` does not step the control boundary
   (HC mode does). D-131.

**Craft (polish backlog):**

9. Clipboard fallback focus loss; inspector copy timer race / stale
   hex after reselect. D-14.
10. Icon stroke 1.75 vs spec 1.5 inline; dividers full-bleed not
    inset; `--accent-line` unused; colour-only 140ms transitions
    remain under reduced motion; Pass gate icon green (accepted
    deviation); seed-chip ellipsis at long seeds (deliberate).

### 9.5 What is still NOT TESTED (evidence owed before visual PASS)

Live screenshots 360/390/1200 × light/dark/HC (header row 1 at
360/900/1024/1100, first viewport 360×667, strips, verdict, tray),
squint thumbnails (D-98), live keyboard walk (segmented/menu/
palette/harmony arrows, Esc, header focus-reveal), header
hide/reveal + scroll-spy on real scroll, extremes (320, 200% zoom,
text-spacing, forced colours, reduced motion, coarse pointer),
INP/CLS (D-140), Founder live test. Until then: **Overall PARTIAL,
coverage 82/84, FAIL 0, NOT TESTED D-98 + D-140 + all screenshot/
live-render evidence.**
