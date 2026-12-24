# Color System Studio — UI Redesign Spec (Mira, Designer)

Date: 2026-12-24. Design-only round. Founder direction: fix UI look & feel first.
Inputs: Rhea `research.md`, Kabir `client-audit.md`, current source
(`App.tsx`, `styles.css`, `preview.tsx`, `ui.tsx`, `understand.tsx`),
`designer-prompt.md`, design rulebook full text of every D-ID cited in §9.
No code changed by this spec. Developer implements; QA verdicts by the same D-IDs.
Designer claims are in §9 — this document never writes PASS.

## 0. The one-paragraph design

The page stops being five identical grey admin panels and becomes a colour
instrument: quiet neutral chrome (generated neutrals only), one hero per region,
and the generated colour itself as the loudest thing on every screen. Sections
are de-boxed (space + eyebrow + type carry grouping), the seed field and a live
palette strip sit in the first phone viewport, swatches become contiguous ramp
strips with one inspector row per family, Health opens with a verdict sentence,
Understand moves after Export behind disclosure, and Export presents code in an
inverted tray. Premium comes from geometry, type triplets, hairlines and
restraint — never from a fixed house colour, because the page wears the user's
generated system (seed / mode / high-contrast retheme must hold everywhere).

### 0.1 Condition classification (designer-prompt §3.1, D-126)

| Axis | Value | Consequence in this spec |
|---|---|---|
| Stakes | Low–medium; wrong export = wasted work, fully reversible | No confirmations; act + undo (D-104) |
| Frequency | Occasional sessions, long dwell in one session | Learnable in one visit; density rises after the hero |
| Expertise | Mixed: designers/devs + curious first-timers | Expert grammar (mono values, ratios, segmented modes) + plain-English ledes |
| Reversibility | Full (undo/redo exists) | Live apply, live preview, no modal gates |
| Convention strength | Strong category grammar (seed → preview → swatches → health → export) | Follow it (D-125); novelty spent only on the strip+inspector |
| Data density | High (8×12 steps, 416 pairs, diagnostics) | Strips, divided rows, tabular numerals — not card piles |
| Input & context | Phone-first 360px, touch + keyboard, English UI, page wears generated vars | ≥44px targets, no hover-only meaning, chrome colours only from generated roles |

Condition sentences for the load-bearing decisions:

> Because the page wears the generated system (input & context) and benchmarks
> wear fixed brands, we adopt benchmark *mechanisms* translated into generated
> roles; if a fixed brand palette were ever introduced, chrome could carry
> identity and this restraint could relax (D-90).
>
> Because touch is primary and density is high, swatch detail lives in one
> inspector row per family instead of 96 meta cards; if this were a
> fine-pointer-only expert console, per-swatch meta could return at power tier
> (D-12, D-83).
>
> Because stakes are low and reversibility is full, seed edits apply live and
> Reset needs no confirmation; if an action became irreversible, it would get
> consequence-first friction instead (D-104, D-126 playbook).

### 0.2 Preserved inventory — nothing removed (checked against source)

Every existing feature/control survives; relocation/collapse only where noted:

- Seed: colour picker, seed text field, Apply seed, OKLCH L/C/H sliders +
  number inputs, seed lock.
- Rules: Energy slider + number + lock; Harmony 6 options + lock; Neutral
  temperature 3 options + lock; Gamut target 2 options.
- Actions: Randomize (the one primary in Create), Undo, Redo, Reset to
  defaults, keyboard Ctrl/Cmd+Z / Shift+Z.
- Mood presets: all 6 preset cards.
- Reproduce code: "Your reproduce code" + Copy code; "Apply a reproduce code"
  + Apply code — **relocated** to Export §Share (was mid-Create).
- Mode: Light / Dark / Light+HC / Dark+HC — **relocated** to sticky header
  (was inside See), decomposed into Light|Dark segmented + High-contrast
  toggle composing the same 4-value state. One canonical home (D-88).
- See: Acme preview (sidebar nav 4 items, hero, 3 buttons + feedback, 3 KPIs,
  projects table 4 rows, 4 alerts), palette 8 families × 12 steps, copy hex,
  pin/unpin per step, gamut information per step.
- Health: pass/warn/fail/pairs counts, diagnostics with Apply fix / manual
  fix, failing-pairs disclosure, CVD simulation (original + protan/deutan/
  tritan) for 4 semantic solids.
- Understand: 10 laws + confidence labels, big-systems comparison (8 rows),
  decision framework, standards status — **relocated after Export**, grouped
  behind disclosure.
- Export: all 12 adapters, honesty text per adapter, file list with
  select/Copy/Download per file, code preview.
- Engine-not-ready banner, empty states, feedback live regions, skip link.

Only added control: "Wrap lines" toggle in the code tray header (§7.4).
Only deleted *presentations* (not features): §10.2 delete list.

### 0.3 Breakpoints and page frame [House]

| Token | <640px (phone-first) | 640–899px | ≥900px |
|---|---|---|---|
| Page gutter | 16px | 24px | 32px |
| Content max-width | none (360−32=328 at 360) | none | 1200px incl. gutters → 1136 inner |
| Section gap | 48px | 48px | 64px |
| Header height | 104px (2 rows, hide-on-scroll) | 104px | 64px (1 row, never hides) |
| `scroll-margin-top` per section + `scroll-padding-top` on `html` | **112px** (104+8) | **112px** | **88px** (64+24) |

No horizontal crop at 320px: `minmax(0,1fr)` + `min-width:0` everywhere
(keep current discipline), `overflow-wrap:anywhere` only on mono/code/hash
strings (D-25), tables transform instead of scrolling (§4.2, §6).
`scrollbar-gutter: stable` on `html` and on the code tray (D-87).
Shell height uses `100svh` fallback `100vh` where a full-height rule is needed;
bare `100vh` alone is banned (D-26.14, D-87).

---

## 1. Token layer — exact values

All numbers labelled. [House] = our measurable choice with reason; review
trigger stated. Where Rhea's research values conflict with the rulebook
(type sizes 12/14/24, control radius 8, card radius 12), the rulebook wins
(designer-prompt §2 hierarchy: D-IDs above competitor patterns) — Rhea's
*mechanisms* (triplets, 4px base, strip geometry, tray, motion budget) are
adopted; her exact sizes are re-expressed on house scales. Registered in §9.4.

### 1.1 Colour roles — generated vars only (D-20, D-22.2, D-116.4, D-127)

The studio chrome consumes semantic aliases of the existing generated vars.
Developer adds aliases in `systemVars()` / `:root` fallbacks; components bind
to aliases, never to step numbers or raw hex (swatch/CVD/preset colour blocks
are *content*, exempt, and keep `forced-color-adjust:none`).

| Alias | Source var (generated role) | Job |
|---|---|---|
| `--surface-page` | `--bg` (neutral 1) | Page, raised card fill (light), input fill |
| `--surface-card` | `--bg-subtle` (neutral 2) | Resting card on page |
| `--surface-well` | `--component` (neutral 3) | Segmented tray, table head, code well (dark), inset |
| `--surface-hover` | `--component-hover` (neutral 4) | Hover fill, neutral controls |
| `--surface-active` | `--component-active` (neutral 5) | Pressed fill, neutral controls |
| `--line-hairline` | `--border-subtle` (neutral 6) | Dividers, card edge where tone is not enough |
| `--line-control` | `--border` (neutral 7) | Interactive boundary (input, secondary button) |
| `--line-strong` | `--border-strong` (neutral 8) | Hover boundary, focus-adjacent |
| `--text-low` / `--text-high` | neutral 11 / 12 | Secondary / primary text (existing names kept) |
| `--accent-solid` / `-hover` | `--primary-solid` 9 / `-hover` 10 | The one primary action per region |
| `--accent-text` | `--primary-text` (primary 11) | Selected-chip label, prose links |
| `--accent-tint` / `-tint-hover` | `--primary-bg` 3 / `-bg-hover` 4 | Selected fill (chips, nav, file row, lock/pin pressed) |
| `--accent-line` | `--primary-border` (primary 7) | Selected boundary where a boundary is the signal |
| `--on-accent` | `--on-primary` | Text on accent-solid — always paired (D-20) |
| `--focus-ring` | `--focus` (primary 8) | Focus indicator, every theme |
| `--status-{success,warning,danger,info}-{bg,line,text,solid}` | existing semantic vars | Status trio icon+label+colour; bg tint only per §1.5 |

Accent discipline (D-20, D-98): primary hue means exactly one thing in chrome —
*the primary action / current selection*. It is removed from: nav links
(neutral), ghost buttons (text-high), feedback text (text-high + icon),
confidence badges (neutral), standard-status text (text-high), file-selected
(tint fill is selection — allowed), honesty box (deleted as a box, §7.3).
Status hues mean status only; epistemology (law/measured/heuristic) goes
neutral. Squint test target: first seen = seed strip / primary button /
verdict, never borders or badges.

Mode branching: developer sets `data-mode="light|dark|light-hc|dark-hc"` on
`.studio` so elevation/tray recipes can branch (§1.5). Colour values still
come only from generated vars; `data-mode` selects *recipes*, never colours.
`color-scheme: light|dark` follows the mode family (D-21).

### 1.2 Spacing [House, D-26.9 tiers]

Scale: **2 · 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64**. No other layout values;
40px exists only as a control-height geometry, never as spacing.
Review trigger: a value outside the scale appearing twice becomes a token or dies.

| Job | Value |
|---|---|
| Optical nudge | 2 |
| Tight pair (icon+label dense, number under swatch) | 4 |
| Related items (label→field, icon+label, chip gap) | 8 |
| Dense component inner (compact row padding-block, inspector gap) | 12 |
| Standard component inner / card padding | 16 |
| Group separation (between control groups, family header→strip is 8; group→group) | 24 |
| Major section inner separation (subsection blocks) | 32 |
| Page/hero separation (section gap phone) | 48 |
| Section gap desktop / empty-state breathing | 64 |

Grouping ratios (D-27): within-group gap `g`, between-group ≥2g,
between-section ≥3g or full tier jump. Concretely: field inner 8, fields in a
group 16, groups 32, sections 48/64. Label→field 8; field→next-label ≥24
(label ownership ≤½). Heading space-above : below ≥1.5:1 — section head sits
in the section gap; H2→lede 8, lede→content 24.
Space ownership (D-26.10): parent owns sibling space via `gap`; component owns
inner space via `padding`; no layout `margin` on children outside prose flow.

### 1.3 Type — role triplets [House scale D-26; mechanism Rhea/Radix]

System stack kept (no webfont this round): `system-ui, -apple-system,
'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`;
`-webkit-font-smoothing: antialiased`. Mono:
`ui-monospace, 'SF Mono', Menlo, Consolas, monospace`.
Sizes only from **11 / 13 / 16 / 19 / 23 / 28 / 33**; max 5 sizes per region.
Weights 400/500/600 only (700 reserved, unused this round — hierarchy from
size+space+text-high/low, not blackness). `text-wrap: balance` headings,
`pretty` ledes/prose (D-25). Prose measure ≤68ch aim, 45–75 band (D-26.7);
lede `max-width: 68ch` (verify by rendered character count, QA).

| Role token | Size/leading | Tracking | Weight | Use |
|---|---|---|---|---|
| `type-display` | 33/36 desktop, 28/32 phone (clamp bounds are scale steps) | −0.02em | 600 | H1 once |
| `type-heading` | 23/28 | −0.015em | 600 | H2 sections; Health verdict; KPI value; gate count is 28/32 |
| `type-title` | 19/24 | −0.01em | 600 | H3 subsections; preview hero title; family name is 16 (below) |
| `type-body` | 16/24 | 0 | 400 | Ledes, prose, law/decision body, seed text input (≥16 stops iOS zoom) |
| `type-ui` | 13/18 | 0 | 500 labels, 600 buttons/nav | Controls, table cells, hints, diagnostics detail |
| `type-meta` | 11/16 | +0.01em (caps eyebrow +0.08em) | 500 | Eyebrow, step numbers, file size — non-essential only, never sole carrier |
| `type-mono` | 13/20 code; 13/18 inline | 0 | 400–500 | Code tray; hex/OKLCH/reproduce values |

Killed sizes (delete on sight): 12, 14, 15, 18, 20, 22, 24, 36, weights
700/800 in chrome. Numbers: `font-variant-numeric: tabular-nums` on every
count, ratio, hex, size, slider value, KPI, gate (D-36); verify `tnum` exists
in shipped system font (1111 vs 8888 end edges coincide) — QA item.

### 1.4 Radius hierarchy [House, D-33]

Family: soft. Concentric rule `inner = max(0, outer − padding)` (hug regime);
flush media keeps outer radius with overflow clip; joined corners 0.

| Surface | Radius |
|---|---|
| Preview frame, code tray, swatch strip outer, resting/raised card (preset, gate, diagnostic, law row group, CVD matrix, inspector) | **18** (xl, card tier) |
| Standard field: text/number input, select, seed field, colour-picker swatch, primary/secondary/ghost button, file row, segmented tray | **12** (lg) |
| Dense: segmented option (12−4 padding), nav link, small button, preview inner cards (content regime, ≤ frame), alert row, chip-that-acts | **8** (md) |
| Kbd/tag corner, focus-ring inner reference | **6** (sm) |
| Pill 999 only: lock toggle, pin toggle, status chip, confidence badge, copy-feedback (deleted), slider thumb, status dot | 999 (D-33.3 boundary) |
| Swatch segments | 0 inner; 18 on the four outer corners of the strip only |
| Edge-touching side (header, full-bleed divider) | 0 |

Focus ring radius = element radius + 2px offset (D-33.4). Card radius ≈4–6%
of card width sanity holds (gate card phone ~160 wide → 18 = 11%… borderline
toy-like; gate/preset cards phone therefore radius **12**, desktop 18.
Registered as proportion condition, §9.4.)

### 1.5 Border & elevation recipes, both modes (D-17, D-18, D-30, D-31)

Separation order: **space → tone → hairline → shadow**. Max 2 container
layers (page → card; inside card, spacing/type/hairline only). Every border
answers "why were space+tone insufficient?" — interactive boundary and
pale-step containment are the standing answers.

| Role | Light (+ light-HC) | Dark (+ dark-HC) |
|---|---|---|
| Page | `--surface-page` (1) | `--surface-page` (1, darkest) |
| Section | transparent, no box, no radius; hairline `--line-hairline` *above* eyebrow (never under title, D-31), full content width | same |
| Resting card | `--surface-card` (2), **no border**, radius 18/12 | `--surface-card` (2), no border |
| Well / tray / inset | `--surface-well` (3), no border | `--surface-well` (3), no border |
| Raised (preview frame, selected segmented option, inspector, popover/menu) | `--surface-page` (1) + 1px `--line-hairline` + shadow `--shadow-raised` | `--surface-well` (3) + 1px `--line-hairline` + inset top highlight `inset 0 1px 0 rgb(255 255 255 / 0.07)` + `--shadow-raised` |
| Input / select | `--surface-page` + 1px `--line-control`; hover `--line-strong` | `--surface-page` (1, sunken in card is correct for wells) + 1px `--line-control`; hover `--line-strong` |
| Secondary button | `--surface-well` + 1px `--line-control`; hover `--surface-hover` | same tokens (steps already re-authored) |
| Hairline divider | 1px `--line-hairline`, inset = row text edge exact 0px (D-31) | same |
| Code tray | bg `--text-high`, text `--surface-page` (inversion pair, D-23) | bg `--surface-well` (3), text `--text-high`, 1px `--line-hairline` (inverted light tray glares in dark; condition §7.4) |
| Status tint bg | only: fail gate when fail>0, warn gate when warn>0, preview alerts/chips (product content), engine banner | same rule |
| HC modes | hairlines step up: divider uses `--line-control`, interactive boundary `--line-strong`, focus ring 3px | same |

Shadows [House, translucent, derived from generated text so they wear the
system]: `--shadow-raised: 0 1px 2px color-mix(in oklab, var(--text-high) 6%,
transparent), 0 8px 24px -16px color-mix(in oklab, var(--text-high) 18%,
transparent)`; `--shadow-overlay` (mode menu): `0 2px 4px …8%, 0 16px 40px
-12px …24%` same derivation. Fallback where `color-mix` unsupported:
`rgb(0 0 0 / 0.08)` / `rgb(0 0 0 / 0.16)` equivalents. Shadow only on raised/
floating layers, never on flat in-flow cards (D-30.3). Draw each border once:
card with tone → inner rows get hairlines, not boxes (Geist mechanism, D-90).
Dark ladder invariant: page 1 < card 2 < well/raised 3 < hover 4 < active 5 —
a card is never darker than its container in dark (fixes current sunken-card
defect); text softened by engine steps 11/12, never pure white/black chrome
(D-19 — QA grep with allowlist).

### 1.6 Control heights & density (D-02, D-83, D-101)

Phone-first comfortable tier is default. Dense tier only under
`@media (hover:hover) and (pointer:fine)` and never below 44 for primary.

| Control | Height / hit area |
|---|---|
| Primary button (Randomize) | 48, padding-inline 24 |
| Seed field row (picker swatch, text input, Apply) | 56 (hero control) |
| Standard button / input / select / disclosure summary / nav link / chip / file Copy·Download | 44 hit; visual = hit |
| Segmented tray | 52 phone (4 padding + 44 option); 44 fine-pointer desktop (4+36 option, hit still ≥44 via tray padding zone) |
| Small button (pin in inspector, lock) | 36 visual pill, ≥44 hit via padding/pseudo-element on coarse pointers |
| Slider row | 44 hit height; track 4px; thumb 24 visual / 44 hit; whole track drags (D-101.1) |
| Table / list row | 48 phone, 44 desktop |
| Icon | 16 primary / 14 inline; stroke 1.75 / 1.5 (D-85); icon+label gap 8 (4 dense) |
| Swatch segment | 56 phone (6×2), 64 desktop (12×1); width ≥44 by construction (328/6=54.6) |

Button padding-inline ≈1.5–2× block (D-26.13): standard 44 → 16 inline;
primary 48 → 24 inline; chip 44 → 16 inline. Icon-side optical delta −2px
(D-26.15) where icon+label.

### 1.7 Motion (D-76, D-77, D-79, D-80, D-81, D-73, D-04)

Exactly three easing tokens; no hard-coded curves, no `transition: all`,
transform/opacity by default, colour transitions declared per property.

| Token | Value | Use |
|---|---|---|
| `--ease-enter` | `cubic-bezier(0.2, 0, 0, 1)` | Entering: menu, disclosure content fade, feedback |
| `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Leaving: menu close, header hide |
| `--ease-inplace` | `cubic-bezier(0.4, 0, 0.2, 1)` | In-place: segmented glide, accordion height, nav indicator |
| `--dur-state` | 140ms | Hover, press settle, chip/lock state |
| `--dur-component` | 200ms | Segmented glide, disclosure, mode colour crossfade, header reveal |
| `--dur-surface` | 280ms | Tall disclosure (>600px content still 280) |
| `--dur-exit` | 160ms | Exits, header hide |

Press: scale 0.98 + colour step on pointer-down, first frame (D-73); release
settles ≤140ms. Hover: begins ≤80ms, ≤150ms, fine-pointer media only; touch
gets pressed state, no hover residue (D-81). Seed/slider change: preview and
strips update instantly (<400ms Doherty, D-04) with **no** colour transition
during drag (transition would lag the hand); mode switch crossfades
background/border/color 200ms via a transient class. No stagger on data
(swatches, gates, files are data, not entry theatre; D-78). Copy feedback:
opacity + translateY(4px→0) 160ms enter, auto-dismiss 4s (keep), aria-live.
Reduced motion (D-79 replace-map): movement/scale/glide → ≤140ms fade or
instant; header hide → instant toggle; colour crossfade off; smooth scroll
off; end states identical. Existing kill-switch is replaced by this map
(blanket `transition:none` can strand `transitionend` listeners — audit).

### 1.8 Focus, forced colours, environment (D-09, D-16, D-131)

Focus: `:focus-visible` 2px solid `--focus-ring`, offset 2px, radius =
element radius + 2; HC modes 3px. Never clipped: strips/segmented/tray keep
4px clearance or inset ring (§4.3 segment ring is inset 2px). Focused element
never under sticky header: `scroll-padding-top` §0.3 + header reveals on
focus-within (§2.1). Forced colours: chrome uses system colours
(`ButtonText` borders, `Highlight` selected/focus outline offset −2/+2);
true-colour blocks (swatch segment, CVD, preset ramp, seed swatch, strip)
keep `forced-color-adjust:none` + 1px `ButtonText` border so pale steps read.
`prefers-reduced-transparency`: header is solid by design (§2.1) — nothing to
swap. `prefers-contrast: more`: hairlines step up as in HC recipe.
Text-spacing override (WCAG 1.4.12) and 200% resize / 320px reflow: no fixed
row heights (min-height only), no `overflow:hidden` labels (D-130).

---

## 2. Header, navigation, mode, intro

### 2.1 Header — wrong → right

**Wrong (current):** sticky ~233px phone / ~160px desktop (title + 3-line
subtitle + 2 nav rows), `scroll-margin-top: 248/176px`, five primary-blue
nav pseudo-buttons, no active state, no seed colour, no mode control,
subtitle taxed on every scroll position (Kabir #1, D-105, D-20, D-42).

**Right:**

- **Desktop ≥900px — one row, 64px, never hides** (D-105.1: desktop saving
  not worth lost discoverability). Left: brand mark + wordmark. Centre-left:
  section nav. Right: seed chip, mode control. Padding-inline 32, gap 24.
- **Phone/tablet <900px — two rows, 104px total, hide-on-scroll** (D-105.1
  HIDE tier, overlay model D-105.4): row 1 = 56px (mark + wordmark + seed
  chip + mode control), row 2 = 48px section nav, horizontally scrollable
  with edge fade + peek (D-40/D-44 mechanism; fade only while scroll remains
  that side). Header overlays scrollport (`position: fixed` equivalent
  behaviour via sticky + transform; scrollport height and scrollTop never
  change; top reserve = 104px). Hide after cumulative ≥64px down past
  scrollTop 96; reveal after cumulative ≥24px up; ±4px jitter dead-zone;
  top zone (≤48) always shown; programmatic/anchor scroll never hides;
  focus entering header reveals instantly and locks while focus remains;
  mode menu open locks it. Motion 200 enter / 160 exit; reduced-motion =
  instant. Hidden header stays in Tab order (no `inert`/`aria-hidden`).
- **Surface:** solid `--surface-page` + 1px `--line-hairline` bottom. No
  glass/blur (D-86 worst-case contrast over arbitrary generated colour
  underneath cannot be proven for every seed; solid is the honest recipe).
- **Brand mark:** 28×28 mini ramp — 4 vertical segments (primary steps
  3/6/9/11 of current mode), radius 8 outer, joined corners 0, hairline ring.
  It rethemes with seed/mode: the logo *is* the product. `aria-hidden`;
  wordmark "Color System Studio" `type-ui` 13/18 weight 600 text-high,
  single line, never wraps or truncates; seed chip yields first (below).
- **Seed chip** (≥640px; hidden <640 where row 1 space is scarce — function
  lands in Create hero, collapse map §9): 5-segment mini ramp 40×16 radius 6
  + seed hex mono 13 text-low. Non-interactive display (not a control, no
  duplicate of seed field).
- **Section nav:** Create · See · Health · Export · Understand (new order,
  Understand last). Links 44 hit, padding-inline 12, radius 8, `type-ui`
  600, colour text-low; hover text-high + `--surface-well`; **active section**
  (scroll-spy, `aria-current="true"`): `--accent-tint` fill + `--accent-text`
  label — the one selection signal, same as chips/file row. Nav is navigation,
  not a toolbar (D-42): no actions live here except mode (global view control
  in global chrome — Kabir #6; mode is view state, not a section action).
- **Mode control (canonical home, D-88):** one control, two geometries
  (collapse map; only one rendered live at a time). Desktop ≥900:
  segmented [Light | Dark] (tray 44, options icon 16 + label 13/600,
  sun/moon glyphs one icon family D-85) + High-contrast toggle pill 44
  ("High contrast", pressed = accent-tint + accent-text), composing the
  existing 4-value `ModeKey`. Phone/tablet <900: mode menu button 44 hit,
  secondary recipe, label = current mode short form ("Light", "Dark",
  "Light HC", "Dark HC") + chevron; menu = raised overlay radius 18
  padding 8, four radio rows 48 (full labels "Light / Dark / Light + high
  contrast / Dark + high contrast", check icon + accent-text on current),
  origin = trigger, Esc closes and returns focus, final pick closes
  (D-102), header locks shown while open (§2.1). Phone row-1 arithmetic at
  360: gutter 32 + mark 28 + gap 8 + wordmark ≈124 + gap 8 + menu button
  ≈104 = 304 ≤ 360, seed chip hidden <640. Changing mode updates page
  vars, `data-mode`, `color-scheme` together; selection signal = raised
  thumb / menu check (D-32 census §8). The old 4-option segmented in See
  is deleted; See shows a text caption only (§4.1).
- Skip link kept, restyled: primary-solid pill, appears top-left on focus,
  z above header, target `#create`.

### 2.2 Intro / hero (scrolls away; not sticky)

**Wrong:** subtitle in sticky chrome; first phone viewport contains almost no
colour (56×40 native picker only); H1 24 smaller than gate count 36 (D-28).

**Right:** intro block, padding-top 32 phone / 48 desktop, max measure 68ch:

- Eyebrow `COLOR SYSTEM STUDIO` type-meta caps +0.08em text-low.
- H1 `type-display` (28 phone / 33 desktop): "One seed in. A verified color
  system out." (subtitle copy promoted to headline, outcome-first D-10).
- Lede `type-body` text-low, ≤2 lines phone: "Set a brand seed, see the
  system as a product and as swatches, check its health gates, then export it
  to the stack you actually use. This page is wearing your system right now."
- No buttons in intro (primary action lives in Create, first viewport);
  no gradient banner, no bento (D-29, D-115). Intro total ≈150px phone, so
  header 104 + intro 150 + Create head + seed field + live strip + Randomize
  all land inside a 667px first viewport (§3 order guarantees this).

Section head pattern (all five sections): eyebrow `01 · CREATE` (meta caps,
text-low; number tabular) → H2 `type-heading` 23/28 → lede `type-body`
text-low ≤68ch. Gaps: eyebrow→H2 8, H2→lede 8, lede→content 24. Hairline
above eyebrow for sections 02–05 (§1.5). One hero per region named in §3–§7.

---

## 3. Create — seed hero, live strip, rules

Region hero: **the seed + its live palette strip**. One primary action:
**Randomize system**. Desktop layout: two columns — controls
`minmax(0,1fr)` (≈656 at 1136 inner) + live preview rail 416, gap 32;
rail `position: sticky; top: 88px` (header 64 + 24). Phone: single column,
order below. The rail is the direct-manipulation feedback loop (D-15, D-103):
every slider/segmented move repaints it instantly.

### 3.1 Seed hero field

**Wrong:** seed text squeezed to ~114px phone, `oklch()` string truncated in
its own field; three apply paths (blur + Enter + Apply button) (D-88, D-08).

**Right:** field group, label row (label `type-ui` 600 "Brand seed color" +
lock toggle right, §3.5), then seed row height **56**, gap 8:

- Colour picker: 56×56 swatch button, radius 12, generated seed colour fill,
  1px `--line-control` ring, native `input[type=color]` retained (function)
  but visually the swatch itself; `aria-label="Pick seed color"`.
- Text input: flex 1 (phone: 328−56−8−88−8 = 168 min; Apply shrinks first),
  mono 16/24 (body size, no iOS zoom), padding-inline 16, radius 12,
  `--surface-page` + `--line-control`. Long `oklch()` scrolls inside field;
  never truncated visually at rest for hex; field shows full value on focus.
- Apply seed button: secondary, height 56, padding-inline 16, **enabled only
  when text differs from applied seed** (dirty). One apply path: Apply button
  or Enter (same activation). Blur does **not** apply (kills duplicate path).
  Invalid value: inline error under field (icon + text, danger-text, 13/18),
  last valid system stays, field keeps typed text for correction (D-64,
  D-70). Hint 13 text-low: "Hex or oklch() — the primary family is solved
  from this." Locked: hint appends "Locked: unlock to change it." (reason
  reachable, D-69).

### 3.2 Live palette strip + mini sample (the feedback loop)

Directly under seed field (phone) / top of sticky rail (desktop):

- **Palette strip:** 8 family rows? No — one compact block: primary ramp
  12 segments h40 joined, radius 12 outer, hairline ring; below it a row of
  7 solid chips (secondary, accent, neutral, success, warning, danger, info
  step 9) h24, gap 4, radius 6. Caption 13 text-low: "Live — primary ramp
  and family solids in {mode label}. Tap a step in See to copy it."
  Non-interactive (copy's canonical home is See; D-88). Updates on every
  config change, no transition during drag (§1.7).
- **Mini product sample** (desktop rail below strip; phone: omitted —
  strip + seed already prove colour in first viewport, full preview in See;
  collapse map §9): raised card radius 18 padding 16 containing a static
  sample — title 16/600, body 13 text-low 2 lines, solid button visual +
  outline visual + status chip visual. `aria-hidden="true"` decorative
  sample with visible caption "Live sample — full preview in See". No real
  buttons (duplicate-action ban); it is a picture of the system, labelled so.

### 3.3 Action row (moved up, under strip)

**Wrong:** Randomize below three segmented controls, below phone fold;
Undo/Redo disabled-grey with no reason; Reset ghost link destroying pins/locks.

**Right:** row directly under live strip, gap 8, wrap allowed:

- **Randomize system** — primary, 48, full-width phone / auto desktop
  (padding-inline 24). The region's one accent-solid (D-48).
- Undo / Redo — secondary 44, icon 16 + label; disabled state §8 with
  reason in the hint line below (always present, reserved height 18,
  D-72): "Undo becomes available after a change. Ctrl/Cmd+Z undo,
  Ctrl/Cmd+Shift+Z redo. Randomize keeps locked settings." Hint text swaps
  first sentence by state; height reserved so nothing shifts.
- Reset to defaults — ghost, text-danger label (destructive meaning, D-20),
  separated by `margin-inline-start:auto` desktop / own row-end phone.
  No confirmation (undoable, D-104); feedback line confirms + names undo:
  "Reset to defaults, pins and locks cleared. Undo restores your system."
- Feedback line: reserved min-height 24, `type-ui` 600 text-high + status
  icon where relevant, `aria-live="polite"`. Never primary-blue text.

### 3.4 Fine-tune + rules (grouped, one decision per group)

Group order: OKLCH fine-tune → Harmony → Temperature + Energy → Gamut →
Mood presets. Group gap 32, field gap 16, label→control 8 (D-27 ratios).
Labels shorten to outcome noun + hint carries the sentence (kills
label-as-paragraph): label `type-ui` 600 text-high; hint 13/18 text-low
below control, max 2 lines.

**OKLCH sliders** (fieldset, legend `type-title` 19? No — legend `type-ui`
600 "Fine-tune seed in OKLCH", no bordered fieldset box; grouping by space):
each slider phone geometry — label row height 32 (label 13/600 left:
"Lightness (L)" / "Chroma (C)" / "Hue (H)"; number input right 76×36 visual
44 hit, mono 13 tabular, end-aligned) then track row 44 hit, full content
width 328 (track ≥200px requirement exceeded; Kabir 64px defect dead).
Desktop: one row 44 — label 160, track flex, number 80. Slider anatomy
(D-101): track 4px `--surface-active` radius 999, filled portion
`--accent-solid` (the one accent needle per control, D-101.3), thumb 24
`--surface-page` + 2px `--accent-solid` ring + shadow-raised; whole track
drags; value tabular fixed-width slot; arrows/Home/End/PageUp/PageDown
native + declared; no inertia glide past release point (D-101.7).
End captions where meaning needs them: Chroma "Muted ↔ Colorful" is hint
text, not track furniture. Locked seed disables fieldset + reason (§3.5).

**Energy slider:** same anatomy; label "Energy", hint "How vivid the whole
system feels — chroma budget 0.4 (muted) to 1.5 (electric). Contrast
contracts hold at every setting." End labels Calm/Vivid as 11 meta text-low
under track ends (not beside track stealing width). Lock beside label.

**Harmony (6 options) — chips, not fake segmented** (D-01 grouping, Kabir:
wrapping segmented = tag cloud). Chip grid: phone 2 cols × 3 rows, desktop
3×2; chip height 48, radius 12, padding-inline 16, label 13/600 start-aligned;
unselected `--surface-card` fill text-high; selected `--accent-tint` +
`--accent-text` (one signal); hover `--surface-hover`. Selected option's hint
sentence shows below grid (keep current hint copy, 13 text-low, reserved
min-height 36 = 2 lines, D-72). Lock beside group label "Harmony" +
hint "Where secondary and accent hues come from." moves to group hint line
above grid (consequence up front, D-12).

**Neutral temperature (3) — true segmented:** tray §1.6, options Cool /
Warm / Brand-tinted equal fill (D-116.3), label 13/600. Group hint:
"The tint of greys and surfaces." Lock beside label.

**Gamut target (2) — true segmented:** options shortened to "sRGB" /
"Display P3"; hint carries outcome: "Which screens you author for. sRGB =
every screen (safe default); Display P3 = more vivid solids on wide-gamut
displays. Badges and fixes aim at this gamut." No lock (as today; grammar
note §3.5).

Segmented anatomy (all instances): tray `--surface-well` radius 12 padding 4;
option radius 8, text-low 13/600; hover text-high; **selected: raised thumb**
`--surface-page` (light) / `--surface-hover` step 4 (dark — never step 1
sunken) + shadow-raised + text-high; glide transform 200ms `--ease-inplace`
from previous position (D-39/D-80), cancellable, reduced-motion instant.
Disabled segmented: §8.

### 3.5 Locks — quiet until used

**Wrong:** four "Lock" pills as first-visit furniture; lock/pin/reproduce =
three unexplained "keep" concepts (D-12, D-125).

**Right:** lock toggle = icon-only pill 36 visual / 44 hit, lock glyph 14,
text-low, `--surface-card` fill; `aria-label="Lock seed color"` +
tooltip (350ms, D-43) "Lock — Randomize and presets keep this".
Pressed: `--accent-tint` + `--accent-text` + closed-lock glyph + visible
label "Locked" appears (pill grows; label row reserves no width — growth
pushes nothing, label is start-aligned, lock end-aligned).
One explainer line under Create lede replaces per-control mystery:
"Lock anything you have decided — Randomize and presets keep locked
settings. Pins (in See) keep one exact step colour." Three keep-concepts
named once, together (D-142). Gamut/mode have no lock by design: gamut is
an authoring target, mode is view state — stated in their hints, so absence
reads as grammar, not omission.

### 3.6 Mood presets

**Wrong:** lone 32px seed square, 1-col phone ≈660px, amber heuristic badge
on heading reading as warning (D-20, D-103).

**Right:** H3 "Mood presets" + lede sentence keeps honesty without badge:
"Starting points, not science (heuristic). Each sets seed, harmony,
temperature and energy; locked settings are kept. Judge the result in See
and Health, not by the name." Grid: phone 2 cols, ≥640 3 cols, gap 12.
Card: resting card radius 12 phone / 18 desktop, padding 16, whole card is
the button (≥44 by construction), text start-aligned:
mini-ramp strip full card width h24 (5 segments: primary 3, primary 9,
secondary 9, accent 9, neutral 9 — from a real `buildSystem(presetConfig)`
per preset, memoized, current mode; if engine unavailable, strip is one
seed-colour segment and card still applies preset — no invented colours,
D-95), name 16/600, outcome 13 text-low 2 lines max.
Hover: `--surface-hover` + translateY(−1px) 140ms fine-pointer only;
press scale 0.98. Applied feedback via Create feedback line (existing copy).

Reproduce code leaves Create (§7.1). Create ends with presets.

---

## 4. See — preview, then swatches

Region hero: **the palette strips**. One primary action: none (inspect
region; D-48 allows zero). Preview is support, strips are the product.

### 4.1 Mode caption (mode control moved to header)

Text only, 13 text-low, above preview: "Previewing **Dark + high contrast** —
change mode in the header. Dark and high-contrast are re-authored per hue by
the solver, not inverted. This whole page is wearing the selected mode."
Mode label updates live. No duplicate control (D-88).

### 4.2 Acme preview — de-narrated product

**Wrong:** token-step narration inside sidebar/hero/feedback; box-in-box-in-box;
dark cards sunken; preview type out-shouting studio; phone sidebar stack +
3 stacked KPIs + cut-off table + 4 alerts ≈1400px (D-103, D-30, D-17, D-28).

**Right:** one raised frame radius 18, hairline, shadow-raised (§1.5);
inside, grouping by tone/space only — no bordered hero card, no bordered
KPI cards, no bordered table wrapper.

- **Sidebar** desktop 220, `--surface-card` fill, padding 16, brand
  "Acme Console" 16/600, nav items 44 radius 8 (selected accent-tint +
  accent-text, `aria-current`), **sidebar note deleted from inside** —
  narration moves to caption/disclosure below frame (below).
  Phone: sidebar becomes top bar — brand left, nav as scrollable row 44
  with edge fade; total ≤96px before content.
- **Main** padding 16 phone / 24 desktop, gap 24. Hero: title = current nav
  item, `type-title` 19/24; body product copy 13/18 text-low ≤64ch, e.g.
  Overview: "Your workspace at a glance — projects, revenue and tickets,
  updated just now." (per-nav product sentences, no step numbers).
  Actions: solid primary visual-button "Get started" (preview's own primary,
  belongs to previewed product), outline "View docs", ghost "Dismiss" —
  heights 44, radius 12; feedback line reserved 18, product voice:
  "Workspace created." / "Docs opened in a new tab." / "Dismissed."
  (exact strings developer's, product-plausible, no token narration).
- **KPIs:** 3 across at every width (phone card ≈104 wide): resting tone
  `--surface-card` radius 12 padding 12; label 11 meta caps text-low,
  value `type-heading` 23/28 tabular, delta 13 text-low with ▲/▼ glyph +
  words ("+4.2% this week" — sign + text, never colour alone, D-21.1).
- **Projects table:** desktop real table, head row `--surface-well`,
  row 44, hairline row dividers inset to text edge, status chip pill
  (icon+label+tint, product content may be expressive). Phone: transform to
  stacked rows (D-100 table-vs-cards): row = project name 13/600 + status
  chip end-aligned; owner 13 text-low under name; hairline between rows;
  no horizontal scroll, nothing cut off.
- **Alerts:** 4 compact rows, radius 12, padding 12 16, icon 16 + title
  13/600 + body 13 text-low inline after title (one block, wraps);
  tint bg + line per status (product content). Gap 8. Phone total ≈4×64.
- **Below frame:** caption 13 text-low + disclosure "How the roles map"
  (summary 44) containing the old narration verbatim-ish: sidebar steps,
  hero text pair guarantee, button step mapping. Honesty preserved,
  illusion intact (D-103, D-12).

### 4.3 Palette — ramp strips + inspector (signature change)

**Wrong:** 96 bordered cards, colour ≈28% of card, phone 1-col ≈18,000px,
desktop ramp wraps 7+5, hover-only copy hint, 96 pin buttons + 96 gamut
badges + 96 OKLCH lines at equal weight (D-22.2, D-84, D-43, D-116).

**Right:** legend once above first family (teach grammar once, D-142):
"Steps 1–2 backgrounds · 3–5 component surfaces · 6–8 borders · 9–10 solids
· 11–12 text. Tap a step to copy its hex; pin keeps that exact colour
through every future change." 13 text-low, tabular numerals.

Per family (gap 32 between families):
- **Header row** height 24: family name 16/600 ("Primary") + job summary
  13 text-low ("brand solid and actions") on one baseline; pinned count
  meta end-aligned when >0 ("2 pinned", 11 meta text-low).
- **Strip:** contiguous segments, gap 0. Desktop ≥900: 12×1, height 64.
  Phone/tablet <900: **6×2**, each row height 56, rows joined (shared edge,
  corners: row1 top 18, row2 bottom 18, middle corners 0). Hairline ring
  around strip only: `box-shadow: inset 0 0 0 1px var(--line-hairline)` so
  pale steps read on pale page. Segment = `<button>`, background = step hex
  (content colour), `forced-color-adjust:none`.
- **Step numbers** below each segment/row: grid matching segment columns,
  11 mono text-low tabular, centred, height 16, gap 4 from strip. Never text
  on colour (pair unproven per step, D-21).
- **Inspector row** (one per family, replaces 12 meta blocks): raised card
  radius 18 padding 12 16, min-height 64, gap 12, items centre:
  colour chip 40×40 radius 12 (selected step, hairline ring) ·
  name block: "Step 9 · Solid" 13/600 + role/job 13 text-low ·
  values block: hex mono 13 tabular + OKLCH mono 13 text-low (stacked
  phone, inline desktop) · gamut meta text 13 text-low (rules below) ·
  pin toggle pill end-aligned 36 visual/44 hit ("Pin exact color" /
  "Pinned — tap to unpin" aria-label; visible label "Pin"/"Pinned") ·
  copy feedback slot reserved min-width 96 desktop / full-width second line
  phone: "Copied #2563eb" 13/600 text-high + check icon, fades §1.7.
  Phone inspector wraps to 2 rows (chip+name+pin / values+gamut+feedback);
  height grows, nothing truncates (D-110: hex/OKLCH never truncated).
- **Interaction:** tap/click segment = select + copy hex (feedback in that
  family's inspector + aria-live). Keyboard focus on segment = select
  (inspector updates, focus ring inset 2px `--focus-ring` + 1px
  `--surface-page` inner offset so ring reads on any step colour);
  Enter/Space = copy (native button). Hover fine-pointer: inset outline
  2px `--line-strong`, no inspector change, no layout shift; cursor pointer.
  Press: brightness filter step + scale 0.98 on segment content only —
  segment box never moves (joined geometry). Default selected: step 9
  every family. Selected segment signal: inset ring 2px `--text-high` +
  number below becomes text-high 600 (one composite signal; census §8).
  `aria-label="Primary step 9, solid, #2563eb. Activate to copy hex."`
  plus `aria-pressed` for selected? No — selection is inspector state;
  use `aria-current="true"` on selected segment, pressed reserved for
  toggles (pin/lock/HC). Developer keeps semantics honest (D-128).
- **Pin indicator on strip:** pinned segment gets 6px dot top-start inset 6,
  fill `--surface-page`, ring 1px `--text-high` (reads on pale and saturated
  steps, forced-colours: `ButtonText` ring). Pin state also in inspector +
  family header count — dot is the at-a-glance signal, inspector is the
  control (not duplicate controls; dot is indicator, D-32 census names it).
- **Gamut badge rules (badge diet, D-84):** no per-segment badge. Inspector
  gamut meta always present as quiet text: "sRGB" / "Display P3 only" /
  "Outside sRGB". Strip marker only when step is **outside the selected
  gamut target**: 8px triangle top-end inset 6, fill `--warning-solid`,
  ring `--surface-page`; meaning in inspector text + segment aria-label
  appends "outside sRGB target". When target = Display P3 and step is
  sRGB-only, no marker (inside target). 90+ identical "sRGB" badges die;
  the exceptional fact interrupts, the routine fact whispers.

Family order unchanged: primary, secondary, accent, neutral, success,
warning, danger, info. Phone height per family ≈ header 24+8 + strip
112+numbers 32 + inspector ~96 + gaps ≈ 288; 8 families ≈ 2,300px
(was ≈18,000). Desktop per family ≈ 24+8+64+20+64+32 ≈ 212; total ≈1,700.

---

## 5. Health — verdict first, quiet gates

Region hero: **the verdict sentence**. One primary action: none; Apply-fix
buttons are secondary (the verdict's implied action sits with diagnostics,
D-82.6).

### 5.1 Verdict + gates

**Wrong:** four saturated cards, "0 Fail" screaming pink, counts repeated in
hint below, 36px count outranking product name, phone 1-col ≈440px, no
verdict (D-82, D-84, D-32, D-28).

**Right:**

- **Verdict line** (aria-live polite): status icon 20 + sentence
  `type-heading` 23/28 600 text-high, one of exactly:
  - fail>0: "Not safe to ship — {fail} failing pair(s) to fix."
  - fail=0, warn>0: "Safe to ship — 0 fail, {warn} warning(s) to review."
  - all pass: "Safe to ship — every declared pair passes."
  Subline 13 text-low: "Pass / warn / fail over {pairs} declared pairs in
  every mode. No health score — an unexplained weighting would be marketing,
  not evidence." (lede honesty kept, moved under verdict). Icon colour:
  danger only when fail>0, warning only when warn>0, success when clean —
  colour encodes result, never category (D-20).
- **Gate grid:** phone **2×2**, ≥640 4 across; gap 12. Card: resting card
  radius 12 phone / 18 desktop, padding 16; icon 16 top, count 28/32 600
  tabular text-high, label 13/600 text-low ("Pass", "Warn", "Fail",
  "Declared pairs"). Neutral always, except: fail card tint
  `--danger-bg`+`--danger-line`+danger icon **only when fail>0**; warn card
  tint only when warn>0. Zero is neutral grey — a perfect system looks calm.
  Pairs card icon info-grey always (it is a denominator, not a result).
- Duplicate counts hint paragraph **deleted** (D-32). Disabled-exempt
  sentence survives as caption 13 text-low under grid: "Disabled-state
  legibility is a warning by design — WCAG exempts inactive components
  from contrast requirements."

### 5.2 Diagnostics + failing pairs

- H3 "Diagnostics" `type-title` 19. Empty state: quiet well radius 18
  padding 16, check icon + "No diagnostics. Every declared contract holds
  for this config." 13/18 (never blank, D-55).
- Diagnostic row: resting card radius 18 padding 16, gap 8, start-aligned.
  Head row: severity icon 16 (coloured by severity — this *is* the
  interruption) + title 16/600 + severity label 11 meta caps text-low
  end-aligned. Detail 13/18 text-low ≤68ch. Metric line mono 13 tabular:
  "Measured 3.92 vs required 4.50" (2dp, unrounded verdict behind it, D-21).
  Left border 4px severity-solid **deleted** (triple signalling; icon+label
  is the signal, D-84). Apply fix: secondary button 44, label
  "Apply fix — {description}", wraps to 2 lines max, text start-aligned,
  width auto phone full-width when label >40 chars. Manual fix: 13 text-low
  with wrench icon, no fake button (keep current honesty).
- Failing-pairs disclosure: summary 48, label "{n} declared pairs not
  passing — metric vs threshold", chevron rotates 200ms. Rows 48 min,
  hairline dividers inset to text edge: status icon+label 13/600 (Fail/Warn,
  coloured text) · two swatch chips 20×20 radius 6 (foreground, background,
  hairline rings, `aria-hidden` — names carry meaning) ·
  "{foreground} on {background} ({mode})" 13 · ratio mono 13 tabular
  end-aligned "3.92:1 / 4.50:1". Phone: ratio wraps under names, chips stay.
  Seeing the failing pair in a colour tool is the point (Kabir).

### 5.3 CVD simulation matrix

**Wrong:** grouped by family, phone stack ≈880px; comparing families under
one simulation means scrolling (job mismatch).

**Right:** matrix — rows = simulation, columns = family.
Header row: corner label "Solid step 9" 11 meta caps + family names
13/600 (Success/Warning/Danger/Info) over 4 columns. Rows: Original,
Protan (red-blind), Deutan (green-blind), Tritan (blue-blind, approximate).
Row label 13/600 text-high + sublabel 11 meta text-low where needed.
Swatch cell height 48, radius 12, hairline ring, gap 8; phone grid:
label column 88 + 4 cells flex (328−88−24=216 → 54 each); desktop label
160 + cells flex. Original row caption under each cell: hex mono 11 tabular
text-low (simulated values not printed — simulation is comparative, hex
would imply precision tritan does not have; caption says so).
Lede kept + caption: "Meaning never rides on colour alone — labels and icons
carry it too. Tritan simulation is approximate." Unavailable simulation
cell: well fill + "Unavailable" 11 meta centred (keep current honesty).

---

## 6. Understand — after Export, behind disclosure

**Decision: relocate after Export + collapse by group** (Kabir #7, D-12).
Nav order Create · See · Health · Export · Understand; eyebrow `05 ·
UNDERSTAND`. Anyone who wants tokens never scrolls past the essay; anyone
who wants the essay finds it one nav tap away, deep-link `#understand`
opens the section (disclosures inside stay user-controlled; deep-link to a
group anchor opens that group, D-62).

**Wrong:** 10 equal law cards + 720px-min table + standards repeated in
footer, inserted mid-task-flow; confidence badges as traffic lights.

**Right:** section head + lede (confidence definitions kept, 13/18? Lede is
`type-body` 16 text-low): "Law = normative standard or physical fact.
Measured = empirical result with a method. Heuristic = convention that
works in practice, not science. Nothing here dresses a heuristic up as a
law." Then four disclosure groups, summary rows 56, hairline dividers,
title `type-title` 19/24 600 + meta count end-aligned ("10 laws",
"8 systems", "5 steps", "5 standards") + chevron. First group (laws)
open by default on desktop, closed phone? No — same default both:
**all closed**, lede + group titles carry the scan (D-119 chunking);
user opens what they came for. Disclosure motion §1.7, siblings glide,
nothing jumps (D-108); summary focus ring full-row.

- **10 laws:** divided rows, no cards. Row padding-block 16, hairline
  between: number mono 13 text-low tabular + title 16/600 + confidence
  badge end-aligned; body 16/24 text-low ≤68ch; implication
  "**In this studio:** …" 16/24 text-high/low mix as today.
  **Confidence badge neutral (D-20, D-84):** pill 24 visual, `--surface-well`
  fill, 1px `--line-hairline`, label 11 meta caps 600 text-low + 6px dot:
  law = filled text-high dot, measured = half-filled (conic) dot,
  heuristic = hollow dot ring. Shape + word, never status colour.
  Same badge recipe replaces the preset-heading badge (deleted there, §3.6)
  — badge census: confidence badges only here.
- **Comparison:** desktop real table (System/Model/Modes/Our stance),
  head `--surface-well`, row min-height 48, stance column widest, text
  13/18, system name 13/600. **Phone: stacked cards** (D-100): resting
  card radius 12 padding 16 per system — name 16/600, model+modes meta
  13 text-low, stance 13/18 text-high labelled "Our stance:" — the point
  of the table is never off-screen; no horizontal scroll, no 720px min.
- **Decision framework:** numbered rows like laws (Step n — title 16/600,
  body 16/24 text-low ≤68ch), hairline dividers.
- **Standards status:** divided rows: name 16/600 + status 13/600 text-high
  (not primary-blue) + body 13/18 text-low. Footer no longer repeats this
  (§7.5) — one canonical home (D-88).

---

## 7. Export + footer — deliverable, then ending

Region hero: **the code tray**. One primary action: **Download** of the
selected file is the conversion moment — but per-file Download buttons are
equal-rank siblings; primary styling goes to none of them (D-48 zero-primary
inspect/export region is honest; Copy/Download secondary 44, selected file
row carries selection signal). If Founder later wants one solid Download,
it belongs in tray header for selected file and file-row Downloads become
ghost — registered option, not this round (duplicate-action risk, D-88).

### 7.1 Share / reproduce (relocated from Create)

First block in Export, H3 "Share this exact system", resting card radius 18
padding 16, two fields stacked phone / 2-col desktop gap 24:
"Your reproduce code" read-only mono 13 input h48 + Copy code secondary 44;
"Apply a reproduce code" input h48 + Apply code secondary 44 (Enter = same
activation). Hints kept. Feedback goes to Export feedback line (reserved
24, aria-live) — Create feedback copy updated to point here after
Randomize: "Randomized. Locked settings kept; reproduce code is in Export."
Relocation registered §9.4 (temporal consistency: old Create location gone
completely this round, no half-migration, D-125).

### 7.2 Format picker — grouped

**Wrong:** ungrouped native select truncating longest label; dozen adapters,
native-vs-mapping distinction invisible (D-01, D-125).

**Right:** label "Export format" + group hint "Native formats generate the
format itself. Mappings fill another system's names from our solved roles —
labelled, never claimed as generation."
- **Phone <900:** native `<select>` full-width h48 radius 12 with two
  `<optgroup>`s: "Native formats" (CSS custom properties, Tailwind CSS v4
  @theme, MUI colors.json (hex), DTCG 2025.10 tokens + resolver, Plain
  system JSON, Android Compose Color) and "Naming mappings" (Material 3
  role mapping, Fluent 2 alias mapping, Primer functional mapping,
  Atlassian token grammar mapping, Apple color sets (.colorset), Figma
  variables-shaped JSON). Grouping follows each adapter's honesty text
  (Compose honesty says native; Figma honesty says variables-shaped only →
  mapping group). Developer adds `group: 'native'|'mapping'` metadata —
  presentation only, adapter behaviour untouched.
- **Desktop ≥900:** radio-card grid 3 cols gap 12, group headings
  `type-ui` 600 text-low above each grid ("Native formats" / "Naming
  mappings"). Card: resting card radius 12 padding 12 16, min-height 56,
  name 13/600 + kind meta 11 caps text-low; selected = accent-tint +
  accent-text name (one signal, same as chips); real radio semantics
  (`role=radiogroup`, arrow keys, D-128). Same state as phone select —
  collapse map, not duplicate control (one rendered at a time by breakpoint;
  developer must not render both live).

### 7.3 Honesty caption (not an alert)

Blue box + "Honesty:" label **deleted**. Under picker: caption 13/18
text-low ≤68ch, kind word bold text-high first: "**Native format.** OKLCH
custom properties per mode…" / "**Naming mapping.** …" — adapter honesty
text verbatim after the kind prefix (developer strips leading
"Native format:"/"Mapping:" duplication if present in string; meaning
unchanged). Quiet caption, read once, never trains alert-blindness (D-14).

### 7.4 File list + code tray

- **File rows:** divided rows (no per-row boxes), min-height 56, hairline
  dividers inset to text edge. Row: filename button mono 13/600 text-high
  start-aligned (`aria-pressed` selected, overflow-wrap anywhere, never
  truncated — D-110) · size 11 meta tabular text-low ("12,480 bytes") ·
  Copy + Download secondary **44** padding-inline 16. Selected row:
  accent-tint fill radius 12 (fill breaks divider rhythm intentionally —
  selection signal) + filename accent-text. Phone: two-line row — line 1
  filename + size, line 2 Copy/Download equal-fill halves (D-116.3).
- **Code tray:** radius 18, padding 0, overflow hidden; header bar 48
  padding-inline 16, hairline bottom in tray colours: filename mono 13/600
  + size meta + **Wrap lines** toggle pill end-aligned (only added control;
  pressed = wrap `pre-wrap` + anywhere; default off = horizontal scroll
  with edge fade while scroll remains, D-44; fade never covers focus ring).
  No Copy/Download in tray header (canonical home = file row, D-88).
  Body: mono 13/20, padding 16, max-height 480, overflow auto both axes,
  `overscroll-behavior: contain`, scrollbar-gutter stable, `tabIndex=0`,
  labelled by filename. Colours §1.5 tray pair: light modes inverted
  (text-high bg / page text), dark modes well bg / text-high text —
  condition: because inverted light tray in dark mode glares and breaks
  the dark ladder (D-17), dark uses well; if QA contrast matrix proves
  inverted pair in dark with comfort, revisit. Monochrome code, no syntax
  rainbow (unproven pairs on tray, D-21; keys accent only if pair ≥4.5:1
  proven in matrix — not this round).
- Copy feedback: inline in file row area / Export feedback line (§7.1 slot
  shared, reserved height) + aria-live. **Floating copy pill deleted**
  (covers the control it confirms; D-14, D-09).

### 7.5 Footer — end like a product (D-07 peak-end)

**Wrong:** ends on legal disclaimer + "working title" unfinished signal.

**Right:** hairline above, padding-block 32, three rows phone / one row
desktop space-between:
- Brand mark 28 + "Color System Studio" 13/600 + caption 13 text-low
  "One seed in, a verified color system out."
- Actions: "Copy reproduce code" secondary 44 (same action as §7.1? No —
  duplicate control. Instead anchor link "Share this system ↑" to
  `#export` share block; link, not second live control) + "Back to top"
  ghost 44.
- Standards one-liner 13 text-low ≤68ch: "WCAG 2.2 is the contrast gate.
  Full standards status in Understand." (detail's canonical home is
  Understand §6; footer repeats nothing else). "Working title / local
  studio / APCA excluded" disclaimer block deleted from footer; APCA and
  draft-status facts live in Understand standards rows where they belong.
  No invented version number (D-95: show only real state; add version when
  package version is wired to UI).

Engine-not-ready banner (keep, restyle): warning tint card radius 18
padding 16, icon + 13/18 warning-text, above Create; empty states: well
radius 18 padding 16, 13/18 text-low, dashed border deleted (dashed =
disabled affordance lie; empty is information, D-55).

---

## 8. State matrix — every interactive element

One signal per state, censused (D-32). Selection signal family: tint fill
(chips/nav/file/radio-card/lock/pin/HC pressed) · raised thumb (segmented) ·
inset ring (swatch segment) · dot (pinned indicator). Hover only under
`(hover:hover) and (pointer:fine)`; press paints first frame (D-73);
focus-visible ring §1.8 on everything, never obscured.

| Element | Hover (fine) | Focus-visible | Active/pressed | Selected/on | Disabled |
|---|---|---|---|---|---|
| Primary button | accent-solid-hover 140ms | ring | scale .98 + solid-hover | — | n/a (Randomize always enabled; engine-missing → feedback, not disabled) |
| Secondary button | surface-hover, line-strong | ring | scale .98 + surface-active | — | opacity .45, no press motion, reason in adjacent hint (D-69), label ≥3:1 internal |
| Ghost (Reset, Back to top) | surface-well fill | ring | scale .98 | — | as secondary |
| Nav link | text-high + surface-well | ring | surface-active | accent-tint + accent-text + aria-current | n/a |
| Segmented option | text-high | ring (inset if tray clips) | — | raised thumb + text-high + glide 200ms | whole control .45 + reason hint; selected thumb stays visible |
| Harmony chip / radio card | surface-hover | ring | scale .98 | accent-tint + accent-text + aria-pressed/radio checked | .45 + reason (harmony locked) |
| Lock / pin / HC toggle | surface-hover, text-high | ring | scale .98 | accent-tint + accent-text + glyph/label change + aria-pressed | n/a (lock itself never disabled) |
| Text/number input, select | line-strong | ring + line-strong | — | dirty seed: Apply enables (signal on button, not field) | surface-card fill, text-low, reason hint; locked seed fieldset likewise |
| Colour picker swatch | line-strong ring | ring | scale .98 | shows seed colour (content) | .45 + reason |
| Slider | thumb ring grows 2→3px, ≤150ms | ring on thumb | thumb scale 1.08, value live | filled track accent | .45, thumb hollow, reason hint |
| Preset card | surface-hover + translateY(−1px) | ring | scale .98 | — (momentary action; feedback line confirms) | n/a |
| Swatch segment | inset outline line-strong | inset ring focus + select | brightness step | inset ring text-high + number 600 + aria-current | n/a |
| Disclosure summary | surface-well fill | ring full-row | — | chevron rotates 180°, content glides 200/280ms | n/a |
| File row / filename | surface-well (unselected) | ring | — | accent-tint + accent-text + aria-pressed | n/a |
| Copy/Download | as secondary | ring | scale .98 | copied: check icon + "Copied" label swap 4s in feedback slot, button label unchanged | Copy code disabled when no code + hint reason |
| Preview nav/buttons | as nav/primary/outline/ghost inside preview | ring | scale .98 | nav accent-tint + aria-current | n/a |
| Apply fix | as secondary | ring | scale .98 | feedback + diagnostics recompute; focus moves to verdict line | n/a (manual fix = text, no button) |

Disabled pattern (D-69): one shared recipe — opacity .45, `cursor:
not-allowed`, no press/hover motion, reason text adjacent and reachable
(hint line / locked hint / undo hint), never hover-only tooltip reason.
Loading: engine compute is synchronous/local; no spinner/skeleton invented
(D-71: skeleton only where geometry known and wait real — not here).
Error: seed parse + export failure inline at field/section, icon+text,
input preserved, next action named (D-70). Empty: §7.5 well recipe.

---

## 9. D-ID claim table (designer-prompt §7.1 schema)

```
Surface(s):        Color System Studio single page (Create/See/Health/Export/Understand)
Build / branch:    design spec only, no code; current source as read 2026-12-24
Date:              2026-12-24   Designer: Mira   QA verdicts: pending (QA alone verdicts)
Condition (7 axes): stakes low-medium / frequency occasional-long-dwell /
                   expertise mixed / reversibility full / convention strong
                   category grammar / data density high / input phone-first
                   touch+keyboard, page wears generated vars
Preserved items:   checked Y — §0.2 inventory vs App.tsx/preview.tsx/understand.tsx
Reference set:     Rhea benchmark set (Radix Colors/Themes, Leonardo/Spectrum,
                   Material Theme Builder/M3, Linear, Vercel Geist) — mechanisms
                   only, D-90; exact observed values note-only
```

Claim = **Applied** (spec section is evidence) / **Deviation** (condition +
register §9.4) / **Not checked** (named gap; QA must not read as PASS).
Tier: B=Blocker, W=Warning, C=Craft (designer-proposed; QA/lead owns final).

| ID | Claim | Tier | Evidence in spec |
|---|---|---|---|
| D-01 Hick | Applied | W | Harmony chips grouped, adapter optgroups/radio groups, frequent-first order §3.4 §7.2 |
| D-02 Fitts/target | Applied | B | §1.6 all targets ≥44, primary 48, seed 56; small visual + 44 hit |
| D-04 Doherty | Applied | W | Instant strip/preview update, no drag transition §1.7 §3.2 |
| D-06 Von Restorff | Applied | W | One standout per region named §2.2 §3–§7 |
| D-07 Peak-End | Applied | C | Footer ending §7.5; worst moment (invalid seed/export fail) inline recovery §8 |
| D-08 Signifiers | Applied | W | Tap-to-copy in legend+inspector, lock tooltip+label, no hover-only meaning |
| D-09 Focus | Applied | B | §1.8 ring token, scroll-padding, header focus-reveal |
| D-10 Microcopy | Applied | W | Outcome labels, verdict sentences, honesty caption §5.1 §7.3 |
| D-12 Disclosure | Applied | W | Understand groups, roles-map, failing pairs; consequence never disclosed away |
| D-13 Hierarchy/content hero | Applied | W | De-boxed chrome, colour hero, quiet nav §0 §2 |
| D-14 Feedback tiers | Applied | W | Inline reserved feedback, floating pill deleted, caption not alert |
| D-15 Direct manipulation | Applied | W | Live strip/rail while dragging §3.2; numeric alternative always present |
| D-16 A11y floor | Applied (design) | B | §1.8 + states §8; conformance itself Not checked — QA matrix required |
| D-17 Elevation ladder | Applied | W | §1.5 both modes, dark card never sunken |
| D-18 Shadow/highlight | Applied | C | One shadow token per role, top highlight 7% dark raised |
| D-19 Softened text | Not checked | W | Engine steps 11/12 trusted; QA grep #000/#fff + ratios on shipped seeds |
| D-20 One colour one meaning | Applied | W | Accent census §1.1; status≠epistemology; zero-neutral gates |
| D-21 Contrast pairs | Not checked | B | Spec consumes engine pairs only; QA unrounded matrix both modes + HC, incl. tray pair |
| D-21.1 Never colour alone | Applied | B | Icon+label status, delta sign+words, CVD captions, gamut text |
| D-21.2 Non-text 3:1 | Not checked | B | Boundary steps 7/8/focus 8 by engine contract; QA measures rendered |
| D-22 OKLCH tokens | Applied | W | Semantic aliases only in chrome §1.1; no raw hex outside content/fallbacks |
| D-22.1 Harmony geometry | Applied | C | Harmony options propose; meaning/contrast dispose via Health; angles never verdict |
| D-22.2 Ramps/roles | Applied | W | Strip = addresses 1–12, inspector names job; components consume roles |
| D-23 Tray inversion | Applied | C | §1.5/§7.4 light inverted, dark well (condition stated) |
| D-24 Dark re-authored | Applied (design) | W | All chrome from mode vars; no hardcoded dark colours; QA vibration check |
| D-25 Wrapping | Applied | C | Balance/pretty, anywhere only mono, no justified text |
| D-26 Type/spacing | Applied | W | §1.2–1.3 house scale; Rhea 12/14 rejected §9.4 |
| D-27 Proximity | Applied | W | 8/16/32/48 ratios, label ownership §1.2 §3.4 |
| D-28 One hero | Applied | W | Hero named per region; max 3 emphasis levels + meta |
| D-30 Box-in-box ≤2 | Applied | W | Sections de-boxed; page→card max; border justification §1.5 |
| D-31 Dividers | Applied | C | Above eyebrow only, inset = text edge |
| D-32 One signal/state | Applied | W | Census §8; duplicate counts/hint/pill deleted |
| D-33 Radius | Deviation | C | §1.4; phone card 12 vs desktop 18 proportion condition §9.4 |
| D-34 Card recipe | Applied | C | One resting/raised recipe, gap owned once, selected one signal |
| D-35 Alignment | Applied | C | One main start edge (gutter), numbers end, orphan ban; QA edge census |
| D-36 Tabular numbers | Applied | C | §1.3; font tnum verification is QA item |
| D-42 Navigation | Applied | W | Nav ≠ toolbar; mode = global view control; active state |
| D-43 Hover/touch ban | Applied | W | Hover fine-pointer only, focus parity, tooltip 350ms supplementary |
| D-44 Cut-off says more | Applied | C | Nav scroll fade+peek, code tray fade while scroll remains |
| D-47 Sticky action | Deviation | W | No sticky bar; Randomize moved into first viewport §3.3, §9.4 |
| D-48 One primary/view | Applied | W | Randomize in Create; zero-primary inspect regions; preview primary is preview's |
| D-67 States matrix | Applied | W | §8 + empty/error/disabled recipes; offline N/A (local studio, no network state) |
| D-69 Disabled reason | Applied | W | Shared recipe §8, reasons in hints |
| D-72 Reserved space | Applied | W | Feedback/hint/inspector slots reserved; CLS budget QA |
| D-73 Press first frame | Applied | C | §1.7 scale .98 pointer-down |
| D-76 Easing tokens | Applied | C | Three tokens §1.7, no hard-coded curves |
| D-77 Durations | Applied | C | 140/200/280, exit 160 |
| D-79 Reduced motion | Applied | B | Replace-map §1.7 |
| D-80 Spatial continuity | Applied | C | Segmented glide from previous, disclosure glide, cancellable |
| D-81 Hover/springs | Applied | C | ≤150ms hover, no decorative bounce, effects never overshoot |
| D-82 Dashboard verdict | Applied | W | Health verdict strip §5.1 (hero = verdict, gates support) |
| D-83 Density tiers | Applied | W | Comfortable default; dense segmented desktop fine-pointer only |
| D-84 Status/badge diet | Applied | W | Icon+grey label, fail/warn-only tint, gamut/confidence diet |
| D-85 Icons | Applied | C | 16/14, stroke 1.75/1.5, one family (existing StatusIcon/lock + sun/moon/check/chevron same stroke) |
| D-86 Glass | Applied | C | Rejected for header (solid); no glass anywhere |
| D-87 Viewport/safe-area | Applied | C | svh, scrollbar-gutter, safe-area padding on header/footer |
| D-88 No duplicates | Applied | B | Mode one home, copy one home per surface, reproduce one home; inventory §0.2 |
| D-90 Competitor compare | Applied | W | Rhea mechanisms adopted/rejected with reasons; no copied assets/brand |
| D-95 No fake status | Applied | B | No invented version/score/colours; preset ramp from real config only |
| D-97 Row actions | Applied | C | File row 2 actions, inspector 1, diagnostic 1; pin icon+label |
| D-100 Table vs cards | Applied | W | Preview + comparison transform phone, real table desktop |
| D-101 Slider/picker | Applied | W | §3.4 whole-track, value hero tabular, keyboard complete, no glide |
| D-102 Menu behaviour | Applied | C | Phone mode menu: final pick closes, Esc returns focus §2.1 |
| D-103 Truthful preview | Applied | B | Live strip/sample labelled, Acme de-narrated, roles-map disclosure |
| D-104 Undo/destructive | Applied | W | Reset undoable + feedback; no silent destructive path |
| D-105 Headers | Applied | W | Phone hide tier overlay model; desktop never hides §2.1 |
| D-108 Accordion | Applied | C | Glide, siblings move, chevron paired clock |
| D-110 Truncation | Applied | W | Hex/filename/stance never truncated; wrap rules §4.3 §7.4 |
| D-115 Anti-slop | Applied | W | No gradient banner/bento/glass; subtraction list §10.2 |
| D-116 Responsive collapse | Applied | W | Collapse map §0.3 + per-section phone geometry; primary+consequence first viewport |
| D-119 Chunking | Applied | C | One decision per group, Understand grouped, legend once |
| D-125 Consistency | Deviation | W | Nav order + reproduce relocation + mode decomposition §9.4 (one-round migration) |
| D-126 Condition/conflict | Applied | W | §0.1 axes + condition sentences; conflicts §9.3 |
| D-127 Token architecture | Applied (design) | W | Primitive steps → semantic aliases → components §1.1; versioning = engine's |
| D-128 Semantics/keyboard | Applied (design) | B | aria-current/pressed/radio/disclosure contracts §4.3 §6 §7.2; QA walk required |
| D-130 Reflow/zoom | Applied (design) | B | 320px, min-height rows, text-spacing survival §1.8; QA extremes |
| D-131 Environment | Applied | W | Reduced motion/transparency, contrast-more, forced colours §1.8 |
| D-132 Gesture alternatives | Applied | W | Drag always paired with number/keyboard; tap paired with button semantics |
| D-135 Value before setup | Applied | W | Colour + Randomize in first viewport before rules |
| D-137 Debt pruning | Applied | C | Delete list §10.2 with counts; variants collapse |
| D-139 Component anatomy | Applied | C | §8 state layers per component family |
| D-140 Performance | Not checked | W | Transform/opacity only, no webfont; INP/CLS measurement is QA/dev |
| D-142 Help at doubt | Applied | C | Legend once, keep-concepts explainer, roles-map, honesty caption |
| D-98 Squint/proportion | Applied (design) | W | Dominant neutral >> support >> accent; QA 25% thumbnail both modes |

N/A with reason (excluded from coverage): D-89 (composer scope — no composer
here; spirit adopted via D-14 pill deletion), D-91–D-94, D-96 (chat/extension/
mui surfaces, annex scope), D-49/D-111 settings (no settings screen),
D-50/D-51/D-61/D-120 dialogs/sheets (none introduced), D-52 pricing,
D-53 pointer→D-103, D-03 pointer→D-125, D-29 bento (rejected, no verdict
needed beyond D-115), D-37/D-38 craft/measurement (QA evidence methods),
D-39–D-41 tabs (nav is anchors, not tablist — do not add tab semantics),
D-45/D-46 icon swap/system beyond D-85, D-54–D-66 flows/search (single page,
no search), D-68 offline (local), D-70/D-71 covered via §8 recipes under
D-67, D-74/D-75 optimistic/partial (local synchronous), D-78 stagger (none),
D-99 share dialog (reproduce code is text share, no access control),
D-106 pagination (96 steps now
strips), D-107 scroll inertia (native), D-109 keyboard timing (no overlay
keyboard), D-112–D-114, D-117–D-118, D-121–D-124, D-129 (forms covered
D-64/D-69 via §8), D-133 command palette (not introduced), D-134 trust
(no irreversible/payment), D-136 localisation (English UI per Founder;
layout uses logical properties so RTL does not break — developer uses
`margin-inline`/`padding-inline`/`inset-inline` throughout),
D-138 dataviz (no charts; CVD matrix labelled), D-141 AI actions (none).

### 9.1 Consistency verdicts (designer claim; QA verdicts separately)

- **External:** category grammar followed (seed→preview→swatches→health→
  export, segmented modes, ramp strips); first-run primary task (change
  seed / Randomize / copy hex / download) needs no instruction.
- **Internal:** visual (one radius family, one card recipe, one selection
  signal family), functional (segmented=raised thumb everywhere, chips=
  tint, toggle=pressed pill), terminology (Lock/Pin/Reproduce named once
  together; Mode caption matches header control), platform (anchor nav,
  native select phone, native colour/range inputs retained), data (counts
  once, hex format once, tabular everywhere), structural (one home per
  control), temporal (relocations complete in one round, §9.4), voice
  (outcome labels, verdict sentences, honesty captions — one shape).

### 9.2 Conflicts resolved (winner → priority level, designer-prompt §3.4)

- Rhea type/radius values vs D-26/D-33 house scales → **rulebook** (level 5
  D-IDs > level 6 competitor patterns). Mechanisms adopted, values translated.
- Accent prominence vs contrast/scarcity → stand out by size/position/tint,
  compliant pairs only (level 3 > 8).
- Density (96 steps) vs target floor → strips keep ≥44 segments, detail in
  inspector (level 3 > 7).
- Header nav persistence vs screen tax → hide-on-scroll phone, never-hide
  desktop (D-105 tiers; level 4 task completion).
- Tray inversion vs dark glare → dark well tray (level 8 hierarchy/craft,
  condition §7.4).
- Understand completeness vs task flow → relocate + disclose, delete nothing
  (level 4 > 8; D-01 vs D-05 resolved by disclosure, not deletion).

### 9.3–9.4 Deviation register

| ID | Deviation | Condition / break reason | Review |
|---|---|---|---|
| D-33 | Gate/preset/inspector card radius 12 phone, 18 desktop | Proportion: 18 on ~160px phone card >10% width reads toy-like (D-33.2 sanity); same family, tier by width | QA screenshot both widths; unify if 18 reads fine phone |
| D-47 | No sticky action bar in Create | Primary moved into first phone viewport (§3.3); sticky bar would float over sliders/inspector and tax 360px width; header already sticky | If live test shows Randomize hunting, add Create-only bar |
| D-125 | Nav order change (Export before Understand), reproduce Create→Export, mode 4-segmented→2+toggle in header | Task-flow order + global view control; complete one-round migration, old homes deleted same round, labels unchanged | Founder live test; temporal debt expires after one release |
| D-26/D-33 (research) | Rhea 12/14/24 type, 8px controls, 12px cards not adopted | Rulebook house scales govern (hierarchy §2); triplet/strip/tray mechanisms adopted | Revisit only if rulebook scales change |

Coverage (designer claim): applicable IDs tabled above; Not checked =
D-19, D-21, D-21.2, D-140 (measurement/QA-owned, named — never PASS by
spec). Self-audit ceiling PARTIAL until QA independent evidence
(screenshots light+dark+HC at 360/390/1200, census, contrast matrix,
keyboard walk, extremes: 320px, 200% zoom, text-spacing, forced colours,
reduced motion, coarse pointer).

---

## 10. Implementation order + delete list

Order = rulebook audit sequence structure → spacing → colour → type →
layout → motion. Each step shippable alone; retheme (seed/mode/HC) verified
after every step. Developer deletes as they go — no patch-on-patch, no
old+new coexisting (half-migration pays both costs, D-125).

### 10.1 Order

1. **Tokens + frame:** semantic aliases §1.1, `data-mode`, spacing/type/
   radius/motion tokens §1.2–1.7, focus/forced-colours §1.8, page frame
   §0.3, de-box sections (panel → section head pattern), header rebuild
   §2.1 (brand ramp, nav active state, mode control relocation, hide-on-
   scroll phone, scroll-margin 112/88), intro §2.2, nav order change.
2. **Create:** seed hero field + one apply path, live strip (+ desktop rail
   sample), action row move, slider anatomy phone geometry, harmony chips,
   temperature/gamut segmented glide, lock quiet state, preset mini-ramps,
   reproduce block removal from Create.
3. **See:** mode caption, preview de-narration + phone transform + roles-map
   disclosure, palette strips + numbers + inspector + pin/gamut rules.
4. **Health:** verdict line, neutral 2×2 gates, diagnostics de-border,
   failing-pair chips, CVD matrix transpose.
5. **Export + Understand + footer:** share block, grouped picker
   (optgroup/radio cards + `group` metadata), honesty caption, file rows,
   code tray + wrap toggle, Understand relocation + disclosure groups +
   neutral badges + phone stacked comparison, footer rebuild.
6. **Motion + states polish:** glide/press/feedback timing §1.7, reduced-
   motion replace-map, state matrix §8 sweep, delete-list verification
   grep (§10.2 counts → 0), QA handoff with this spec's D-ID table.

### 10.2 What developer must delete (count before/after in report)

- `.panel` box recipe (bg+border+radius16+padding24) — 5 instances → de-boxed sections.
- Header subtitle block; `scroll-margin-top: 176px/248px` → 88/112.
- Nav primary-blue link style; mode segmented inside See (1 control, relocated).
- Seed blur-apply handler (duplicate path); fieldset border box.
- Reproduce `code-grid` in Create (relocated to Export, not duplicated).
- Preset single-square `.preset-swatch` 32px; heuristic badge on presets heading.
- Preview narration strings inside frame (sidebar note, hero step text,
  button feedback step text) → roles-map disclosure; preview inner card
  borders (hero/KPI/table wrapper).
- `.swatch-grid` card layout + `.swatch-meta` + per-card pin button +
  per-card gamut badge + hover copy hint — 96 instances → 8 strips + 8 inspectors.
- Gate tint classes as default (`.gate-pass/warn/fail/pairs` saturated) →
  neutral + conditional tint; duplicate gate-count hint paragraph;
  diagnostic 4px left borders.
- Confidence colour classes (`.confidence-law/measured/heuristic` tints) →
  one neutral badge; `.standard-status` primary colour.
- `.compare-table { min-width: 720px }` phone behaviour → stacked cards.
- `.honesty-label` blue box; floating `.copy-feedback` pill; dashed
  `.empty-state` border.
- Button variant sprawl: `.btn-solid`, `.btn-outline` (preview-only visuals
  may keep local names but must map to primary/secondary recipes),
  `.btn-small` 32px → secondary 44; 12 button styles → primary / secondary /
  ghost (+ preview visuals) — census in report.
- Off-scale type sizes 12/14/15/18/20/22/24/36 and weights 700/800 in
  chrome — grep count → 0. Spacing values outside §1.2 scale → 0.
- Blanket reduced-motion `transition:none !important` → replace-map §1.7.

### 10.3 QA handoff evidence required (designer does not verdict)

Light + dark + both HC screenshots at 360 / 390 / 1200 (header, Create first
viewport, strips, Health verdict, Export tray); squint 25% thumbnails;
contrast matrix unrounded (text, boundary, focus, tray, selected, disabled
reason); target-size census (≥44); edge census D-35; accent/badge/button
variant census; keyboard walk (header reveal, segmented arrows, strip
focus-select + Enter-copy, disclosure, radio cards); extremes (320px,
200% zoom, text-spacing, forced colours, reduced motion, coarse pointer);
retheme proof (3 seeds × 4 modes — chrome follows, no fixed colour leaks);
preserved-inventory check §0.2 item by item.
