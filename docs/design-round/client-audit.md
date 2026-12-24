# Client audit — Color System Studio, first open

**Persona:** Kabir, first-time client/user. No code changed.
**Method:** Read `App.tsx`, `styles.css`, `preview.tsx`, `ui.tsx`, `understand.tsx`, `content.ts` in full; simulated first open at 360–390px, then desktop (~1200px), light and dark, section by section. Geometry below is computed from the CSS (padding, minmax, min-heights), not eyeballed.
**Verdict in one line:** The engine sounds trustworthy; the page looks like a grey admin form with an essay attached. A color tool whose first screen contains almost no color will not be believed, no matter how honest the copy is.

---

## The 2-second test (what I don't understand on first open)

1. **Where is my color system?** On a 360px phone the first viewport is: sticky header (~233px, see below) + "Create — set the seed and the rules" + lede + seed field. The only generated color visible is a 56×40px native color input. No palette, no preview, no proof. I am asked to fill a form before I have seen the product (D-103 live preview, D-28 one hero, D-98 squint test — squinting shows grey boxes and blue text links).
2. **Why are there locks on everything?** Four "Lock" pills (seed, energy, harmony, temperature) appear before I know what Randomize does. Locking is a second-visit feature presented as first-visit furniture (D-12 progressive disclosure, D-01 Hick).
3. **What do I press?** The one primary button (Randomize) is in the right column, below three segmented controls — on phone, well below the fold. The loudest things above the fold are five blue nav links and four lock pills (D-48 one primary per view — technically satisfied, practically invisible; D-06 Von Restorff spent on nav).
4. **Is "Acme Console" my product or documentation?** Its sidebar note and hero paragraph explain token step numbers ("neutral steps 2–3, primary step 11 text"). The preview reads like docs wearing a product costume, so I trust neither (D-103).
5. **Am I done / is it safe?** Health gives four big numbers and no verdict sentence. "416 pass, 6 warn, 0 fail" — can I ship? Nobody says (D-10 outcome microcopy, D-82 hero metric/verdict).

---

## Header / nav

- **Header height is the single worst geometry problem.** Phone 360px: `header-inner` padding stays `16px 24px` (the ≤900px breakpoint never reduces it), title 24px + subtitle wrapping to ~3 lines + nav wrapping to 2 rows of 40px links + gaps ≈ **233px sticky, forever** — ~29% of an 800px viewport, ~36% of a 667px one. The CSS confesses it: `scroll-margin-top: 248px` on mobile, `176px` desktop. A quarter of my phone is permanently spent on a title, a subtitle I read once, and five links (D-105 headers must not eat the screen).
- Desktop is better but still ~100px+ sticky, and the 176px scroll-margin leaves a dead gap above every anchored section — sections land floating below the header with empty space, which looks broken.
- **No brand mark, no seed color, no mode toggle in the header.** The product is color; the chrome is grey (`--bg-subtle`) with blue text. The mode switch (Light/Dark/HC) is buried in See — while I'm in Create or Export I cannot flip dark to check my work, even though the whole page "wears the mode" (D-42 navigation is not a toolbar — but the one global view control belongs in global chrome).
- Nav links are all `primary-text` blue, bold, pill-hover — they look like five buttons competing with the actual primary action, and there is **no active-section state**, so the nav never tells me where I am (D-42, D-32 one signal per state, D-20 accent = primary action only; here blue means nav, link, selected, focus, info, law badge, pin and lock).
- Subtitle is good copy trapped in the wrong place: it repeats on every scroll position for the whole session. It belongs in a hero that scrolls away, not in sticky chrome.

## Create

- **Form-first, product-nowhere.** Two columns of controls (desktop) / one long column (phone) with zero live result beside them. Dragging Lightness/Chroma/Hue or Energy changes… a number, the Randomize button's tint, and nav link color. The feedback loop that sells a color tool — *move slider, watch palette* — requires scrolling to See (D-15 direct manipulation, D-04 feedback, D-103). A mini palette strip / mini preview pinned inside Create is missing.
- **Phone slider rows are unusable.** Inner width at 360px = 360 − 32 (main) − 32 (panel) = 296px. OKLCH row: label flex-basis 120 + number input 88 + two 12px gaps ⇒ **range track ≈ 64px wide**. Energy row: "Calm" + "Vivid" + 88px number + gaps ⇒ track ≈ 96px. I cannot fine-tune hue on a 64px track; the number input is doing the slider's job (D-02 Fitts, D-101 picker/slider).
- **Seed row squeezes the text input to ~114px** (56 color + gaps + "Apply seed" button). A hex fits; an `oklch(0.55 0.15 260)` string is visually truncated in its own field. Also: typing applies on blur *and* there is an Apply button *and* Enter — three apply paths for one field, so I'm unsure which one is real (D-88 no duplicate controls, D-08 affordance).
- **Segmented controls stop looking segmented.** Harmony has 6 options (Analogous…Mono); at phone width and even in a ~540px desktop column they wrap into 2–3 ragged rows of unequal-width pills — a tag cloud, not a segmented control. Mode (Light / Dark / Light + high contrast / Dark + high contrast) wraps the same way. Selected state is a white fill + hairline border + faint shadow: on the grey track in light mode it's subtle; **in dark mode selected is `--bg` (step 1, darkest) on a step-3 track — selected looks sunken/disabled, and the black shadow is invisible** (D-17 elevation in dark, D-32, D-125 consistency).
- **Every control is a paragraph.** Label-as-sentence ("Harmony — where secondary and accent hues come from") + options + hint sentence, ×6 controls, plus fieldset legend, plus ledes. Scanning cost is enormous; nothing is visually primary (D-10, D-119 chunking, D-27 proximity — inner gaps and group gaps are too similar to read as groups).
- **Inconsistent control grammar:** locks on seed/energy/harmony/temperature but *not* gamut, *not* mode; pins are a second, different "keep this" concept introduced later; reproduce-code is a third persistence concept. Three ways to keep things, none explained together (D-125, D-05 smart defaults — defaults should absorb this).
- **Reproduce code gets prime Create real estate** — two full fields ("Your reproduce code", "Apply a reproduce code") before presets. This is share/export functionality sitting in the middle of creation, with a long code truncated in a text input. First-timers don't have a code and don't need one yet (D-12).
- **Action row:** Randomize + Undo + Redo + Reset ghost in one wrapping row (2 rows on phone). Reset looks like a text link but destroys pins/locks; Undo/Redo sit disabled-grey on first open, advertising machinery I haven't used (D-69 disabled with reachable reason — no reason given; D-47 primary action scrolls away, no sticky bar).
- **Presets look unfinished:** a lone 32px seed square per card — no secondary/accent/neutral mini-ramp, so "Fintech Trust" vs "Health Calm" is judged by one chip and a name, exactly what the lede tells me not to do. Phone: `minmax(220px,1fr)` in 296px ⇒ **1 column, 6 stacked cards ≈ 660px**. Desktop: 4 + 2 ragged rows. The amber "heuristic" badge on the heading reads as a warning about the presets (D-20: amber = warning *and* heuristic; green = success *and* measured; blue = primary *and* law *and* info).
- Native `input[type=color]`, native range (only `accent-color`), native select elsewhere: browser-default chrome inside a tool selling design quality is a cheap signal (D-115 anti-slop).

## See — mode switch, Acme preview, 96 swatches

- Mode label is just "Mode" — the one terse label in a page of sentence-labels (D-125). And it lives here only; see header.
- **Preview is box-in-box-in-box:** panel (grey, r16) → preview (border, r16) → hero/KPI/table/alerts (borders, r12). Three container layers, every surface outlined, no elevation except one faint shadow in the whole app. Flat grey-on-grey borders = admin-template cheap (D-30 max two layers, D-17 elevation ladder, D-115).
- **Dark mode inverts elevation:** cards/inputs/swatch-meta use `--bg` (neutral step 1) inside `--bg-subtle` panels (step 2), so in dark mode every card is *darker* than its container — sunken holes instead of raised surfaces. In light mode the same recipe looks raised. One recipe, opposite depth per theme (D-17, D-24).
- Preview copy breaks the illusion (token-step narration in sidebar, hero, and every button's feedback line). Feedback text under the hero buttons explains step numbers instead of behaving like a product. KPI values (28px) and hero title (24px) are larger than the studio's own section titles (22px) — the fake product out-shouts the real one (D-28).
- Phone preview: sidebar stacks on top (brand + 4 nav pills + 3-line note ≈ 180px before any content), KPI grid `minmax(180px,1fr)` in ~254px ⇒ **3 stacked KPI cards**, table (Project/Owner/Status + nowrap status chip) overflows into horizontal scroll with **no scroll affordance** — the Status column is simply cut (D-44 cut-off must say "more", D-100 table vs cards). Four full alerts stacked. The preview alone is ~1,400px of phone scroll before the palette starts.
- **The 96 swatches are the worst scroll in the product.** Card = 56px color block + meta (title, hex, OKLCH, badge row, 32px Pin button) ≈ 190px tall; color is ~28% of the card — in a color tool, each card is mostly white text area.
  - Phone 360px: grid `minmax(148px,1fr)` in 296px inner ⇒ 2×148+8=304 > 296 ⇒ **one column. 96 cards ≈ 18,000px+ of scroll (~23 phone screens)** just for swatches.
  - Phone 390px: two columns, still ~9,000px.
  - Desktop ~1104px inner: 7 columns ⇒ each 12-step ramp breaks 7+5, so the ramp — the one thing that should read as a continuous strip — wraps mid-scale with a ragged second row. Steps should be a 12-wide strip (or 6+6), never 7+5 (D-22.2 ramp as address/role, D-123 grid).
- **Swatch label readability:** OKLCH line 12px `text-low`, gamut badge 12px, copy hint 11px. Role titles use `overflow-wrap: anywhere` — long role names will break mid-word. Steps 1–2 (near-white in light, near-black in dark) are invisible against the card meta surface, separated only by a hairline `border-subtle` — the lightest/darkest steps look like empty cards. "Copy hex" hint is **hover-only: on touch it never appears**, so phone users have no signifier that tapping a swatch copies (D-43 touch ban on hover, D-08 affordance, D-02 — pin/lock/small buttons are 32px, under the 40px primary target the CSS itself cites).
- **96 Pin buttons + 96 gamut badges + 96 OKLCH lines** is badge/button spam: every card shouts three secondary facts at equal weight, so none reads (D-84 badge diet, D-01, D-06). Pin is an expert, rare action given a full-width button on every card; gamut badge repeats "sRGB" 90+ times to say nothing. Family headings ("Primary — brand solid and actions") repeat the lede's step-job explanation per family without a visual step-role legend tied to the strip.

## Health

- Desktop gate cards are the best-looking thing on the page. Phone: `minmax(180px,1fr)` in 296px ⇒ **1 column, four ~110px cards ≈ 440px to say four numbers** (D-116 responsive collapse — these should be 2×2 on phone).
- **Zero still screams:** "0 Fail" sits in a full pink/red card, "0 Warn" in amber. Color is encoding the *category*, not the *result*, so a perfect system looks alarming at a glance (D-20, D-84, D-98 squint — squinting at Health shows red/amber/green/blue equally, i.e. "problems!").
- No verdict sentence, and the counts are then repeated in a hint paragraph directly under the cards (duplicate signal, D-32/D-88). Gate count type (36px) is the largest on the page — bigger than the product name (D-28).
- Diagnostics: severity word + icon + colored left border + title is triple-signalling (fine for a11y, heavy visually); "Apply fix — …" buttons will vary wildly in length. The failing-pairs `<details>` list is raw contract text (`foreground on background (mode) — x:1 vs y:1`) with no swatch chips, so I can't *see* the failing pair in a color tool.
- **CVD grid groups by family, but the job is comparing families under one simulation.** Success/warning/danger/info cards stack vertically on phone (~880px total), so comparing "danger vs success under deutan" means scrolling between cards. A simulation-rows × family-columns matrix would answer the question in one glance. Captions are 13px `text-low`, "Tritan (blue-blind, approximate)" wraps; original hex is in the caption but simulated values aren't shown.

## Understand

- This is a documentation site inserted between Health and Export in the task flow (Create → See → Health → **essay** → Export). Anyone who just wants their tokens scrolls past ~4,500px of phone content or uses nav (D-12, D-01). It should be collapsed, after Export, or its own page.
- 10 law cards, phone 1-column, each a title + badge + body + "In this studio:" paragraph — a wall of equal-weight cards with no scannable summary, no anchors, no "so what" up top (D-119, D-28). Confidence badges compete with titles and reuse status colors (law=blue, measured=green, heuristic=amber) — epistemology dressed as traffic lights (D-20).
- **Comparison table `min-width: 720px`** in a 296px phone viewport: horizontal scroll, no affordance, and the "Our stance" column — the entire point — starts off-screen (D-100, D-44, D-110 truncation). Same risk pattern as the preview table.
- Decision steps and standards cards repeat footer/lede content (standards status is stated in Understand *and* again in the footer). Repetition reads as padding (D-88).

## Export

- Native `<select>` not full-width: it sizes to content and truncates the longest adapter label on phone; a dozen adapters in one dropdown with no grouping (native vs mapping) despite the honesty copy making that distinction central (D-01, D-125).
- The blue "Honesty:" box appears for every adapter — a permanent info-alert that trains me to ignore alerts, and "Honesty:" as a label makes me wonder what the other tools are lying about (D-10, D-14 feedback tiers).
- File rows wrap awkwardly on phone (filename flex-220 + size + Copy + Download); Copy/Download are 32px `btn-small` — under target size at the exact moment of conversion (D-02). Selected file = blue tint, same blue as everything else (D-20/D-32).
- **Code preview looks unfinished:** `white-space: pre`, 13px, plain `--bg` surface, no syntax color, no line numbers, no wrap toggle, max-height 480 with two-axis scroll. On phone every line scrolls sideways. A token file is the deliverable; presenting it as raw unstyled text in a white box undersells it (D-115, D-44 overflow affordance).
- Copy feedback is a fixed bottom pill floating over content — the one floating element in an app whose comments promise "nothing floats"; it can cover the Download row it just confirmed (D-14; Founder D-89 spirit).

## Footer

- Ends the product on a legal disclaimer: "Color System Engine (working title) — local studio… APCA is excluded from the core." No version, no next step, no share/export CTA, nothing to do (D-07 peak-end — the ending is a caveat). "Working title" + "local studio" + honesty labels + heuristic badges collectively signal *unfinished* even where the work is done.

## Cross-cutting: hierarchy, consistency, cheap signals

- **Type hierarchy is inverted:** gate count 36 > KPI 28 > h1 24 = preview hero 24 > h2 22 > subsection 18. The fake product and the audit numbers outrank the brand and the task (D-28, D-26 one scale with role tokens — sizes here are ad-hoc per component).
- **Every panel is the same grey rounded box** (bg-subtle + hairline + r16 + 24px padding): Create (task), See (product), Health (verdict), Understand (essay), Export (conversion) have identical visual weight, so the page has no rhythm and no climax (D-13 hierarchy/harmony, D-98 proportion, D-27 — 24px gap everywhere, inside and between).
- **Twelve button styles:** primary, solid, secondary, outline, ghost, small, lock pill, pin, preset card, segmented option, nav link, preview nav, file-name. Same job, many costumes (D-125 consistency OS, D-34 one card recipe).
- **One blue, eight meanings** (nav, selected, focus, info, law, pin, lock, file-selected) and status colors reused for epistemology (D-20 one colour one meaning).
- **Cheap/unfinished signals:** system-ui with no brand type or mark; no icons beyond status/lock; native color/range/select chrome; flat hairline borders with essentially no elevation system; grey-on-grey panels barely separable from page bg in light mode (`neutral-1` vs `neutral-2`); sunken cards in dark mode; "Acme", "working title", disclaimer footer.
- **What already works (keep):** outcome-first labels, icon+label status (never color alone), visible focus ring, honest empty states, undo/redo, page wearing the generated system, no invented health score, reserved feedback space in Create (D-72). The bones are right; the *look* doesn't cash the cheque the copy writes.

---

## Top 15 fixes, ranked by impact

1. **Shrink the sticky header to one row** (mark + name + nav + mode toggle), subtitle moves to a scrolling hero or dies. Target ≤56px phone. Fix scroll-margin to match. (D-105, D-42) — *Reclaims ~180px of every phone screen, permanently.*
2. **Show the product in the first viewport:** live mini-preview + palette strip inside/atop Create that updates as seed/sliders move. First screen must be mostly color. (D-103, D-15, D-28, D-98)
3. **Rebuild swatches as ramp strips:** 12 steps in one row (desktop) / 6+6 or horizontal strip (phone), color block dominant, meta on demand (tap/expand) instead of 96 text cards. Kill the 18,000px phone scroll. (D-22.2, D-119, D-116)
4. **Demote per-swatch chrome:** pin and gamut badge off the card face (detail popover/expand; badge only when *not* sRGB). Visible "tap to copy" signifier on touch. (D-84, D-08, D-43, D-01)
5. **Fix phone control geometry:** slider rows stack label above track (track ≥200px), number input smaller/inline; seed row wraps Apply below or icon-button; segmented controls become select/chip-rows that don't pretend to be segmented when wrapping. (D-02, D-101, D-116)
6. **Move mode switch to header** (global view control in global chrome) and give nav an active-section state; nav stops being five blue pseudo-buttons. (D-42, D-32, D-20)
7. **Give panels hierarchy:** Create/See/Export are the product; Understand collapses or moves after Export (or own page). Vary surface/weight by importance instead of five identical grey boxes. (D-13, D-28, D-12)
8. **Health verdict + honest zero states:** one verdict sentence ("Safe to ship — 0 fail, 6 warn"), gate cards 2×2 on phone, zero-count cards neutral not red/amber, delete the duplicated counts paragraph. (D-82, D-20, D-32, D-116)
9. **Fix dark-mode elevation:** cards/inputs/selected-segment lighter than container in dark, not darker; selected state needs a signal that survives dark. (D-17, D-24, D-32)
10. **Make Acme a product, not documentation:** remove token-step narration from inside the preview (move to a caption/toggle outside it); preview title/KPI type below studio hierarchy. (D-103, D-28)
11. **Tables that fit phones:** preview table and 720px compare table become stacked cards or get visible scroll affordance with sticky first column; "Our stance" must not start off-screen. (D-100, D-44, D-110)
12. **One button system, one blue:** collapse 12 button styles to primary/secondary/ghost (+small), reserve primary blue for the primary action and focus; confidence badges go neutral. (D-125, D-20, D-48, D-34)
13. **Export like a deliverable:** grouped adapter picker (native vs mapping), 40px Copy/Download, code block with surface contrast, wrap toggle, filename + size hierarchy; honesty label becomes quiet caption, not blue alert. (D-02, D-14, D-115)
14. **Presets show a mini-ramp** (seed/secondary/accent/neutral chips) and 2-column phone grid; drop the amber heuristic badge from the heading (keep the honest sentence). (D-103, D-20, D-116)
15. **End like a product:** footer with name/version, reproduce-code/share CTA, one next step — standards disclaimer shrinks to a line or moves into Understand only. Reproduce-code fields move out of Create into Export/share. (D-07, D-12, D-88)

**Not in top 15 but noted:** CVD as simulation×family matrix; failing pairs shown with swatch chips; lock pills hidden until first Randomize/preset (or one "lock" affordance explained once); Reset gets danger styling + undo toast instead of ghost link; copy pill anchored so it never covers the control it confirms; brand type/mark so the chrome itself demonstrates design quality.
