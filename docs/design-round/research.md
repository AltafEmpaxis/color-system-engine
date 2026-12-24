# Color System Studio — UI Look & Feel Research (Rhea, Research/R&D)

Date: 2026-12-24. Design-only round. Founder direction: "Pahle to ui design look and feel thik kro."
No code changed by this report. Patterns adopted as mechanisms only (D-90); no copied
assets, code, fonts, logos, or brand colours from any benchmark.

## 0. Condition classification (designer-prompt §3.1)

| Axis | Value | Consequence |
|---|---|---|
| Stakes | Low–medium (wrong export = wasted work, fully reversible) | Speed + clarity over friction; no confirmations |
| Frequency | Occasional sessions, long dwell inside one session | Learnable in one visit; density may rise after the hero |
| Expertise | Mixed: designers/devs (expert schema) + curious first-timers | Expert grammar (mono values, ratios, segmented modes) with plain-English ledes |
| Reversibility | Full (undo/redo exists) | Act fast, show result live, no modal gates |
| Convention strength | Strong category grammar (Radix/Leonardo/Material builders) | Follow it: seed → live preview → swatches → health → export |
| Data density | High (8 families × 12 steps, 416 pairs, diagnostics) | Strips/tables/tabular numerals, not card piles |
| Input & context | Phone-first, touch + keyboard, page wears the generated system via CSS vars, English UI | 44px targets, no hover-only meaning, every surface colour must come from generated roles — chrome cannot import a fixed brand palette |

**Core constraint that decides everything:** our page *is* the product demo. Benchmarks
wear a fixed brand; we wear the user's seed. So premium must come from geometry, type,
spacing, hairlines and restraint — never from a house colour. Any pattern that needs a
fixed accent, fixed dark canvas, or fixed font to look good is rejected or translated
into generated-role terms.

## 1. Current studio — why it does not feel premium yet (source audit)

From `apps/studio/src/styles.css` + `App.tsx` structure (Create → See → Health →
Understand → Export, sticky header + section nav):

1. **Everything is a box.** Page `--bg` → panel `--bg-subtle` + border + radius 16 →
   cards `--bg` + border + radius 12 → chips/badges with borders. That is 3 container
   layers before content (D-30 max 2), and grouping is done by borders instead of
   space/tone (D-27, D-30 order: spacing → tone → border → shadow).
2. **Flat type.** H1 24 / H2 22 / H3 18 / body 16, no letter-spacing, weights 600–800
   everywhere. Adjacent levels differ <1.15× with similar weight = one level plus noise
   (D-26). Nothing is the hero (D-28); the seed — the one thing the user came for —
   looks like every other field.
3. **Uniform spacing.** 24px panel padding, 24px gaps, 16px card padding everywhere.
   Equal gaps = no groups (D-27). Sections, groups and items all breathe the same.
4. **Header eats the screen.** Sticky header wraps to ~160px desktop / ~248px phone
   (see `scroll-margin-top: 176px / 248px`). D-105 violation in spirit: chrome taxes
   every screen; subtitle does not belong in sticky chrome.
5. **Accent spent everywhere.** Nav links, ghost buttons, feedback, badges, selected
   states all use primary. Accent scarcity is what makes the primary action findable
   (D-20, D-06, D-98). Squint test today: borders and badges win, seed loses.
6. **Swatches are cards, not colour.** 12 bordered cards per family, 56px colour block
   + title + hex + OKLCH + badges + pin button. The colour — the product — is maybe
   35% of each card's area. Benchmarks show contiguous ramps where colour is ~100%.
7. **Saturated status boxes.** Four gate cards fully tinted (success/warning/danger/
   info) + tinted alerts + tinted chips. Badge diet (D-84): status = icon + grey
   label; colour only where it must interrupt (fail).
8. **No elevation recipe.** One shadow in the whole file (segmented selected). Light
   mode raised surfaces need shadow-led separation; dark mode needs lighter-step
   surfaces + top highlight (D-17, D-18). Currently both modes are border-only, which
   reads flat/assembled.
9. **Code preview is a white box** identical to every other surface — no tray
   inversion (D-23), no filename bar, mono 13px is fine but the surface says nothing.
10. **Motion is nearly absent** (one 160ms background transition). No press feedback
    (D-73), no segmented glide (D-39/D-80), copy feedback appears without transition.

What is already right and must be preserved: generated-role CSS vars everywhere,
focus-visible token (D-09), 40px+ controls, reduced-motion + forced-colors handling,
tabular-friendly mono values, one selected signal in segmented (D-32), concentric
16/12/8 radius intent (D-33), honest labels, English UI.

## 2. Benchmark table

Evidence labels: [Official] = vendor docs/specs. [Observed] = third-party measurement
of live CSS, note-only for exact values (designer-prompt §2, T5/T6) — mechanism may be
adopted, numbers treated as reconstruction, not law.

| Tool | What feels premium | Exact pattern / value | Adopt / Reject for our studio + why |
|---|---|---|---|
| **Radix Colors** [Official: radix-ui.com/colors] | Colour is the interface; chrome almost disappears. Each of 12 steps has one job, so surfaces never fight | Step jobs: 1 app bg, 2 subtle bg, 3–5 component bg (normal/hover/active), 6–8 borders (subtle/interactive/hover+focus), 9–10 solid + hover, 11–12 low/high-contrast text. Scales shown as contiguous strips, step numbers as the only label | **Adopt** — this is already our engine's role model; make the UI obey it visibly: page=1, panels transparent or 2, controls 3/4/5, hairlines 6, interactive borders 7, hover borders 8, solid 9/10, text 11/12. **Adopt** contiguous swatch strips (see §3.6). Reject APCA as our gate (already decided: WCAG 2.2 pairs are the legal floor, D-21) |
| **Radix Themes** [Official: typography + spacing docs] | Quiet engineered look on a system font stack — proof premium does not need a webfont | 9-step type scale, size/leading/tracking triplets: 12/16 (+0.0025em), 14/20, 16/24, 18/26 (−0.0025em), 20/28 (−0.005em), 24/30, 28/36, 35/40, 60/60 (−0.025em). Spacing: 4, 8, 12, 16, 24, 32, 40, 48, 64. Weights 300/400/500/700. System stack default | **Adopt** triplet discipline (never size without leading+tracking) and the 4-base spacing scale verbatim — it matches D-26/D-27 [House] and our current 4px grid. **Adopt** system stack (zero load, native on phone). Reject 60px display + light 300 for a tool UI |
| **Adobe Leonardo** [Official: adobe/leonardo, Apache-2.0] | The number is the design: swatches generated by target contrast ratio, ratio printed on the swatch; adaptive lightness/contrast/saturation sliders re-theme live | Ratios as input (e.g. 3, 4.5, 7); theme lightness 0–100 (97 light / ~8 dark), contrast multiplier (default 1), saturation 0–100. Output: CSS custom properties + W3C design tokens | **Adopt** ratio-on-swatch / ratio-next-to-pair presentation in Health (we already compute pairs — show the measured number as a first-class label, tabular). **Adopt** "controls paired with numeric input" (slider + number, already present — keep). Reject ratio-as-input generation model: our solver + declared pair graph is the product difference; do not clone their control layout |
| **Adobe Spectrum** (Leonardo's host system) [Observed via published tokens] | Creative-tool density without crampedness; type grows on touch instead of shrinking | Spacing anchored 8px: 4, 8, 12, 16, 24, 32, 48. Body 14/18 desktop → 17/22 small screens. Radius split by role: control 3–6px, container 7–10px (Spectrum 2 larger: buttons 12/20/24 by size) | **Adopt** principle: phone type/targets grow, never shrink (D-02, D-83). **Adopt** radius-by-role naming (control vs container). Reject their small control radii (3–6px reads dated next to our 8px; D-33 house scale governs) and proprietary Adobe Clean (not licensed to us) |
| **Material Theme Builder / M3** [Official: m3.material.io] | Seed → tonal roles → live component preview; hierarchy from surface-container steps, not shadows | 5 surface-container roles (lowest→highest) + surface; outline vs outline-variant (important vs decorative boundary). Type roles: Display 57/64, Headline 32/40, Title 22/28, Body 16/24 & 14/20, Label 14/20, 12/16, 11/16. Shape: 4/8/12/16/28/full. Spacing 8dp scale (space100=8). Segmented: 40dp height, 48dp target, 1dp outline, ≥12dp side padding, 2–5 segments. Buttons 40dp, fully rounded in M3. Touch target 48dp | **Adopt** surface-step hierarchy (maps 1:1 to our neutral 1–5) and outline/outline-variant split (= our border-strong vs border-subtle; use subtle for decoration, strong only for interactive boundaries, D-21.2 3:1). **Adopt** segmented geometry (40 visual / 48 target) but with our tray style, not M3 outline+check. **Adopt** shape scale values 4/8/12/16 (already ours). Reject pill buttons everywhere (D-33: pills only buttons/tags/toggles — our buttons stay 8px), reject 28px extra-large radius on panels (toy-like at tool density), reject Roboto/Google Sans dependency |
| **Linear** [Official: linear.app redesign posts 2024 + later refresh; values Observed] | Calm by subtraction: chrome recedes, content leads; "structure should be felt not seen"; borders softened, separators removed, sidebar dimmed so work area wins | Officially: inverted-L chrome, LCH-generated themes from 3 inputs (base, accent, contrast) replacing 98 hand variables; hierarchy/density raised while visual noise cut. Observed: Inter with −0.01…−0.022em tracking at display, in-between weights (510/590), 4px spacing base, radius 4/6/8/12/16, hairline alpha borders (~5–8% white on dark), near-black canvas with 4 surface + 4 text grey steps, one accent used sparingly | **Adopt** the principles wholesale — they are D-13/D-28/D-115 already: dim the nav/header, soften/remove separators, one accent, tracking tightens as size grows, in-between weight feel via 550–650 where variable system fonts allow (fallback 600). **Adopt** "generated theme from few inputs" as our story (seed = base+accent in one). Reject near-black fixed canvas + fixed indigo accent (our canvas/accent are generated), reject Inter webfont dependency (system stack + tracking gets 90%), reject desktop-app density on phone |
| **Vercel Geist** [Official: vercel.com/geist typography/colors/materials; shadow values Observed] | Gallery emptiness: type + hairlines carry everything; each grey step has exactly one job; elevation is a named material, not ad-hoc shadow | Official: type classes as size/leading/tracking/weight bundles (Heading 72/64/56/48/32/24/20/16/14, Copy 16/14, Label 14/13/12, Button 14 default); colour steps 1–3 component bg, 4–6 borders (default/hover/active), 7–8 high-contrast bg, 9–10 text/icons; "draw each border once", translucent shadows; Materials: base/small radius 6, medium/large/menu/modal 12, fullscreen 16, "favour the lowest elevation that still reads". Observed: border-as-shadow `0 0 0 1px rgba(0,0,0,.08)`, layered soft shadows, dashboard 14px text / 32–40px controls, Geist OFL | **Adopt** material recipe naming (one elevation recipe per role, D-34) and border-once rule (kill double borders where panel+card+chip stack). **Adopt** 14px UI text + mono for technical labels. **Adopt** translucent, layered shadow values as [House] starting point (§3.5). Reject fixed black/white brand, reject 32px control height on touch (D-02/D-83: dense tier is fine-pointer only), Geist font optional-not-needed (OFL, but system stack is lighter; revisit only if Founder wants a brand face) |

Cross-benchmark consensus (the premium recipe, all five agree):
1. One spacing scale, 4px base; grouping by space first, tone second, border last.
2. Type triplets (size/leading/tracking), tracking tightens as size grows; UI text 14,
   body 16, meta 12; weights mostly 400/500/600, bold reserved.
3. Grey/neutral steps each own one job; accent scarce; status quiet until it matters.
4. Hairline 1px borders in a subtle step; interactive boundaries one step stronger.
5. Elevation = tonal step (dark) / soft translucent shadow (light); lowest that reads.
6. Colour shown as contiguous ramps with numbers, not bordered cards with paragraphs.
7. Motion short (120–200ms), ease-out, press feedback immediate, nothing decorative.
8. Header/chrome dimmer and smaller than content; the work is the hero.

## 3. Recommended design tokens [House — reason + review trigger stated]

### 3.1 Spacing scale
`4 · 8 · 12 · 16 · 24 · 32 · 40 · 48 · 64` (Radix/M3/Spectrum consensus; D-26/D-27).
Usage rhythm (group gap ≥2× inner gap, D-27):
- Inline/icon gap 8; label→field 8; field→hint 4.
- Within a group 12–16; between groups 32; between sections 48 desktop / 32 phone.
- Page gutter 16 phone / 24 ≥640px / 32 ≥1024px; content max-width 1200 (keep).
- Panel padding: sections de-boxed (see §3.5) — padding moves to cards: 16 standard,
  20 hero/preview, 12 compact rows (D-34 tiers).
- Review trigger: if a value outside the scale appears twice, it becomes a token or dies.

### 3.2 Type scale (system stack, triplets; D-26)
Font: keep system-ui stack; add `-webkit-font-smoothing: antialiased`,
`font-variant-numeric: tabular-nums` on all numbers/metrics/hex (D-36). Mono:
ui-monospace stack (keep). No webfont this round.

| Role | Size/leading | Tracking | Weight | Use |
|---|---|---|---|---|
| Display (seed hero value, gate count) | 32/36 | −0.02em | 650 (600 fallback) | One per region max (D-28) |
| H1 (page title, in intro not sticky bar) | clamp(28px, 4vw, 36px)/1.15 | −0.02em | 650 | Once |
| H2 section | 24/30 | −0.015em | 650 | Create/See/Health/Understand/Export |
| H3 subsection | 16/24 | −0.01em | 600 | Mood presets, Diagnostics… (separated by space+weight, not size jump) |
| Body / lede | 16/24 | 0 | 400 | Section ledes, prose (measure ≤68ch, D-26) |
| UI / label / button | 14/20 | −0.005em | 500 labels, 600 buttons | Controls, nav, table cells |
| Meta / caption / hint | 12/16 | +0.01em | 400–500 | Hints, hex labels, file sizes |
| Eyebrow (section kicker, table head) | 11/16 | +0.08em, uppercase | 600 | "01 — CREATE" style kickers; the only sub-12 text |
| Mono data | 13/20 (code), 12/16 (inline hex) | 0 | 400–500 | Export preview, reproduce code, OKLCH |

Kill current near-duplicates: 22px H2, 18px subsection, 28px KPI, 36px gate, 800
weights. Weight ceiling 650/700; hierarchy from size+space+colour (text-high vs
text-low), not blackness. `text-wrap: balance` on headings, `pretty` on ledes (D-25).

### 3.3 Radius hierarchy (D-33 house scale: xs4 sm6 md8 lg12 xl18 2xl24)
- Section/panel: **no box, no radius** (de-boxed, §3.5). Preview frame + hero tray: 18.
- Card / code tray / swatch strip outer: 12. Nested inside 18-frame with 6px gap → 12
  is concentric (18−6). Card inside card: banned (D-30) instead of smaller radius.
- Controls (button/input/select): 8. Segmented tray 10 with 3px padding → option 7≈6–8
  concentric (outer = inner + padding). Small buttons/chips-that-act: 8; true tags,
  status pills, lock toggle: 999 (D-33 pill boundary).
- Swatch segments: 0 inner, 12 on the four outer corners only.
- Focus outline radius 4–6, offset 2 (keep D-09 token).

### 3.4 Control heights & density (D-02, D-83)
Phone-first comfortable tier is the default; dense tier only under
`@media (hover:hover) and (pointer:fine)`:
- Primary button / input / select / seed field: **44** (both tiers; seed field 48 —
  it is the hero control).
- Secondary/ghost button: 40. Small button / pin / lock: 36 visual with ≥44 hit area
  via padding or pseudo-element on touch.
- Segmented: tray height 44 (option 38 + 3 padding), each option ≥64 wide, label 14/600;
  on ≥1024px fine-pointer may drop to 36 tray. 2–5 segments (M3); wrap = redesign.
- Nav links: 40 height, 12 side padding, neutral text-low; active = primary-bg +
  primary-text (one signal, D-32). Header total ≤64 desktop / ≤104 phone (two rows:
  title+mode, scrollable nav), shrink/hide on scroll per D-105; subtitle moves to intro.
- Slider rows 44 tall; range thumb ≥24 visual / 44 hit. Table rows ≥44 phone, 40 desktop.
- Icons 16 primary / 14 inline, stroke matched to text weight (D-85).

### 3.5 Border & elevation recipe (D-17, D-18, D-30, D-31, D-34)
Order of separation: **space → tone → hairline → shadow**. One recipe per role:
- **Page:** `--bg` (neutral 1). **Sections:** transparent, separated by 48/32 space +
  eyebrow + H2; optional hairline *above* section (never under title, D-31), inset to
  text edge.
- **Resting card** (preset, law, standard, KPI, diagnostic): surface `--bg-subtle`
  (neutral 2) on page, **no border**, radius 12. Or inverse (white card on subtle
  page) — pick one direction per mode and never mix. Recommended: page 1, card 2,
  inset well (code, table head, segmented tray) 3/`--component`.
- **Raised** (preview frame, selected segmented option, copy toast, any popover):
  light mode `--bg` + `0 1px 2px color-mix(text-high 6%, transparent),
  0 8px 24px -16px color-mix(text-high 18%, transparent)`; dark mode one step lighter
  surface (`--component`) + inset top highlight `inset 0 1px 0 rgb(255 255 255 / .05)`
  + hairline. Shadow colour derived from generated text-high so it wears the system.
- **Hairlines:** 1px `--border-subtle` (neutral 6) for dividers/card edges where tone
  alone is insufficient; `--border` (7) for interactive boundaries (input, secondary
  button, segmented tray edge if any); `--border-strong` (8) hover/focus-adjacent only.
  Draw each border once (Geist rule): if card has tone, inner rows get hairlines, not
  their own boxes.
- **Inputs:** `--bg` fill + 1px `--border` + radius 8; hover border-strong; focus =
  2px focus outline offset 2 (keep). No inner shadow.
- **Dark-mode steps:** page 1 (darkest) → card 2 → well/tray 3 → hover 4 → active 5;
  text 11/12 softened (never pure white, D-19); accent re-authored lighter/less
  chroma (D-24, engine already does this — UI must not hardcode around it).
- **Status:** neutral card + coloured icon/label only; fail state may take tinted bg.
  Confidence badges → grey label + 6px dot (D-84). Chips keep tint (they are the
  product preview, not chrome — preview may be expressive, chrome may not).

### 3.6 Swatch geometry (the signature change)
- Per family: **one contiguous strip**, 12 segments desktop / 6×2 phone, segment
  height 64 desktop / 56 phone, gap 0, outer radius 12, hairline ring around strip
  only (`box-shadow: inset 0 0 0 1px border-subtle` so pale steps read on pale page).
- Step number (1–12) in 11px mono **below** each segment, text-low, tabular — never
  text on colour unless the engine proves that pair (D-21).
- Each segment is a button (copy hex): aria-label "Primary step 9, #2563eb, copy";
  hover/focus: inset 2px outline in focus colour + segment lifts via brightness
  filter, no layout shift; press scale 0.98 (D-73). Copy hint appears in a fixed
  detail row under the strip (selected/hovered step: name, hex, OKLCH, role, gamut,
  pin) — one inspector per family replaces 12 meta blocks. Touch: tap = select +
  copy, detail row updates; pin lives in detail row (44 target).
- Family header row: name 14/600 + role summary 12 text-low ("Backgrounds 1–2 ·
  Components 3–5 · Borders 6–8 · Solid 9–10 · Text 11–12" once, as a legend above
  the first strip — teach the grammar once, D-142).
- Preset swatch: mini strip of that preset's ramp (5 segments, 32×12 total) instead
  of one 32px square — shows outcome, not just seed.
- CVD swatches: keep blocks, radius 8, height 48, hairline ring; labels below.

### 3.7 Code preview treatment (D-23 tray inversion)
- Inverted tray: bg `--text-high`, text `--bg`, radius 12, padding 16–20, mono 13/20.
  In dark mode this inverts to light tray — verify both; if glare, dark mode uses
  `--component` well + text-high instead (condition sentence for designer).
- Header bar inside tray: filename 12 mono + size + Copy/Download small buttons
  (neutral, on-tray contrast proven). No line numbers, no rainbow syntax: monochrome
  + primary-text-equivalent accent for keys only if pair passes 4.5:1 on tray.
- Max-height 480 with scroll (keep), overscroll contained, scrollbar gutter stable (D-87).

### 3.8 Micro-interactions / motion (D-76…D-81, D-04, D-73)
- Durations [House]: hover/state 120ms, segmented glide + copy feedback 180ms,
  theme colour crossfade 200ms (background/border/color only, never layout),
  exit 160ms. Ease-out standard token; no overshoot on tool paths.
- Press: scale 0.98 + immediate colour step (first frame, D-73). Segmented selected
  indicator slides (transform only, origin = previous position, D-80).
- Seed change: preview/swatches update instantly (Doherty <400ms, D-04); colour
  transitions 200ms make the system feel alive without lag. No stagger on data grids
  (D-78 first-entry only, and swatches are data, not entry theatre).
- Copy feedback: fade + translateY(4px→0) 160ms, auto-dismiss, aria-live (keep).
- Reduced motion: existing kill-switch stays (D-79); colour crossfade also off.

### 3.9 Header & hero composition
- Sticky bar: wordmark 16/20 650 + seed chip (mini ramp + hex mono 12) left; mode
  segmented (Light/Dark/…) + section nav right. Backdrop: `color-mix(--bg 85%,
  transparent)` + blur 12px — functional layer only (D-86), hairline bottom.
  Fallback solid `--bg` where color-mix unsupported.
- Intro (non-sticky): eyebrow "COLOR SYSTEM STUDIO", H1, one-line lede ≤68ch, then
  Create hero: large seed swatch/ramp visual + 48px seed input + OKLCH sliders.
  One hero per region (D-28); primary action (Randomize/Apply) is the only solid
  primary button in the region (D-48, D-20).

## 4. D-ID support map

| Recommendation | Governing D-IDs |
|---|---|
| De-box sections; space→tone→border→shadow; max 2 container layers | D-27, D-30, D-13, D-115 |
| Type triplets, kill near-duplicate sizes, measure, balance/pretty | D-26, D-25, D-28 |
| Spacing scale + group rhythm ≥2× | D-26, D-27, D-35 (alignment edges) |
| Radius hierarchy, concentric segmented/strip, pill boundary | D-33, D-34 |
| Accent scarcity; nav neutral; one primary per region | D-20, D-06, D-48, D-98 (squint test) |
| Status quiet, badge diet, fail-only tint | D-84, D-32, D-21.1 (never colour alone) |
| Elevation: tonal dark / shadow light, top highlight, lowest that reads | D-17, D-18 |
| Softened dark text; accent re-authored per theme | D-19, D-24 |
| Hairline steps; interactive boundary 3:1; border drawn once | D-21.2, D-31, D-22 (honest borders) |
| Code tray inversion | D-23 |
| Control heights, dense tier fine-pointer only, targets | D-02, D-83, D-16 |
| Header shrink, subtitle out of chrome | D-105, D-13 |
| Swatch strip + inspector; numbers below, tabular | D-28, D-36, D-21, D-12 (detail on demand), D-90 (mechanism not copy) |
| Motion durations/easing/press/glide/reduced | D-76, D-77, D-79, D-80, D-81, D-73, D-04 |
| Focus visible, never obscured by sticky header | D-09, D-16 |
| Glass only on functional sticky layer | D-86 |
| Tokens named by role, no raw values in components | D-127, D-22.2 (numbers are addresses, roles are jobs) |
| Responsive collapse, phone-first, no horizontal crop | D-116, D-87, D-130 |
| Legend teaching step grammar once | D-142, D-135 (value before setup) |
| Competitor patterns adopted as mechanism with verdicts | D-90, D-125 (convention), D-126 (condition sentences) |

## 5. Reject list (explicit, so designer does not re-import)

- Fixed brand canvas/accent/font from Linear/Vercel/Adobe (page wears generated system).
- M3 pill buttons + 28px radii + ripple; Spectrum 3–6px control radii; Radix 60px display.
- Glassmorphism on cards, gradient hero banner, bento grid on work surface (D-29, D-86, D-115).
- Hover-only copy affordance (touch primary; D-08 signifiers ≥2 cues).
- Saturated gate/alert/badge boxes in chrome (D-84); colour-only status (D-21.1).
- Webfont dependency this round (system stack; revisit only on Founder brand decision).
- APCA as pass/fail gate (advisory only, per blueprint decision; WCAG pairs govern).

## 6. Sources (primary/official first)

- Radix Colors — https://www.radix-ui.com/colors ; scales https://www.radix-ui.com/colors/docs/palette-composition/scales ; aliasing https://www.radix-ui.com/colors/docs/overview/aliasing
- Radix Themes typography — https://www.radix-ui.com/themes/docs/theme/typography ; colour https://www.radix-ui.com/themes/docs/theme/color
- Adobe Leonardo — https://github.com/adobe/leonardo/blob/main/skills/leonardo-colors/SKILL.md (Apache-2.0; ratios/lightness/contrast/saturation model)
- Material Design 3 — colour roles https://m3.material.io/styles/color/roles ; spacing https://m3.material.io/styles/spacing ; segmented specs https://m3.material.io/components/segmented-buttons/specs ; tone-based surfaces https://m3.material.io/blog/tone-based-surface-color-m3
- Vercel Geist — typography https://vercel.com/geist/typography ; colours https://vercel.com/geist/colors ; materials https://vercel.com/geist/materials ; font (OFL) https://vercel.com/font?type=serif
- Linear — refresh principles https://linear.app/now/behind-the-latest-design-refresh ; 2024 redesign via changelog https://linear.app/changelog/page/9
- Observed-value reconstructions (note-only, T5/T6): Linear/Vercel/Spectrum exact
  shadow, tracking and token values from third-party live-CSS measurements found in
  search; used as starting [House] values only, to be verified by designer/QA at
  shipped sizes in light+dark before any PASS claim.

## 7. Handoff to designer

Priority order for the design round (structure → spacing → colour → type → layout →
motion, per rulebook audit sequence): (1) de-box + header slim + hero seed,
(2) type/spacing tokens, (3) swatch strips + inspector, (4) status/badge diet +
accent discipline, (5) elevation/hairline recipe both modes, (6) code tray,
(7) motion. Every value above is [House] unless labelled [Official]/[Standard];
designer records condition sentences for deviations, QA verdicts by same D-IDs.
