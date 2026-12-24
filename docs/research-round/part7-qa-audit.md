# भाग 7 — QA / Citation Audit (पूरे Research Round की जाँच)

> **काम:** Altaf के Color System Engine complete research round का स्वतंत्र QA/citation audit। Research only — कोई code change, deploy या push नहीं हुआ।
> **भाषा:** हिंदी (देवनागरी) + English technical terms।
> **पढ़ा गया:** `part1-history-theory.md` (433 lines), `part2-units.md` (329), `part3-formulas.md` (1135), `part4-ramp-contrast.md` (674), `part5-cvd-tokens.md` (1131), `part6-future-engine.md` (729) + `BLUEPRINT.md`, `docs/research-notes.md`, `docs/research-premium.md`, `docs/color-science-spec.md`, `docs/architecture.md`।
> **तरीका:** (1) brief checklist के हर item को file में खोजा, (2) 10 citations को web पर fetch/search करके claim से मिलाया (§3), (3) 6 numeric claims Python से दोबारा compute किए (§4), (4) सारे contradictions/UNKNOWN एक जगह merge किए (§5–§6), (5) parts के बीच टकराती recommendations को अलग से flag किया (§7)।

---

## 0. एक पंक्ति में verdict

**PARTIAL-PASS — research मज़बूत है, पर "complete proof" नहीं है।** छहों parts मिलकर brief का लगभग हर item छूते हैं और सबसे बड़ी खोजें (blue `maxChroma` bug, dark text overshoot, semantic CVD collapse, focus/placeholder contract छेद, monorepo verdict) सबूत के साथ हैं। लेकिन चार कमियाँ PASS रोकती हैं: **(1)** Part 5 पूरी Roman Hindi में है (देवनागरी 0 अक्षर — भाषा नियम टूटा), **(2)** Phase 2 के 20 theory laws में से आधे से ज़्यादा में numbers/formula नहीं हैं, सिर्फ़ परिभाषा है, **(3)** saturation note सिर्फ़ Part 1 में है, बाक़ी 5 parts में नहीं, **(4)** recommended curve/bell/threshold numbers heuristic प्रस्ताव हैं — किसी part ने उन्हें 1,000-seed run से validate नहीं किया, और parts आपस में कुछ जगह अलग-अलग numbers देते हैं (§7)।

---

## 1. Completeness table — phase × status

| Phase | कहाँ | Status | सबूत / क्या मिला | क्या missing या कमज़ोर |
|---|---|---|---|---|
| **1. History timeline** | Part 1 §1–§2 | ✅ PASS | Newton→DTCG 2025.10 तक हर named item (Goethe, Ostwald, Maxwell, CIE 1960 UCS, 1964 observer, CMC, CIE94, ICC, HSLuv, CIECAM02, CAM16, P3, Rec.2020, HDR, HCT); हर row में साल/व्यक्ति/क्या बदला/समस्या/क्या तोड़ा/किसने बदला; newest (2025–26), deprecated table, draft-not-production table, adopted-vs-rejected (Apple/Microsoft/Google/GitHub/Atlassian/Adobe + IBM/Tailwind) सब मौजूद | Apple/Microsoft generation गणित primary से verify नहीं (part खुद UNKNOWN कहता है); कई तारीख़ें secondary (Wikipedia/LibreTexts) पर हैं, primary नहीं |
| **2. Theory — 20 laws** | Part 1 §3.1–§3.20 | ⚠️ PARTIAL | 20 laws मौजूद: simultaneous contrast, Bezold–Brücke, Abney, Helmholtz–Kohlrausch, Hunt, Stevens, chromatic adaptation (von Kries/CAT02/CAT16), hue torsion, cusp, chroma/saturation/colorfulness, lightness/brightness/luminance, warm/cool, constancy, metamerism, afterimage, irradiation, harmony, semantic meaning, naming, opponent process। हर एक में कथन + UI उपयोग + ग़लत उपयोग है | **Formula सिर्फ़ ~7/20 में, numbers सिर्फ़ ~5/20 में** (QA गिनती: formula-marker 3.1, 3.7–3.11, 3.14 में; numbers-marker 3.1, 3.4, 3.9–3.11, 3.19 में)। Bezold–Brücke/Abney/Hunt/Stevens/warm-cool/constancy/afterimage/irradiation में "formula नहीं, माप का तरीका" भी हर जगह साफ़ नहीं लिखा। Harmony (§3.17) में UI/ग़लत-उपयोग marker ग़ायब |
| **3. Units encyclopedia** | Part 2 Table A–G | ✅ PASS (एक नोट के साथ) | HEX…HDR PQ/HLG, सारे `color()` predefined spaces (srgb, srgb-linear, display-p3, a98-rgb, prophoto-rgb, rec2020, xyz, xyz-d50, xyz-d65), `color-mix()` के 15 interpolation spaces + 4 hue methods, relative color, light-dark, contrast-color, Porter-Duff, Munsell/NCS/Pantone/RAL/HKS/DIC/Toyo/ANPA/Focoltone/Trumatch/spot/ICC — सब मौजूद। Brief की ग़लती भी पकड़ी: lab/lch/oklab/oklch/hsl/hwb `color()` spaces नहीं, अलग functions हैं। Source-of-truth verdict §10 में proof के साथ (OKLCH authoring + OKLab float storage, HEX सिर्फ़ export) | 16-column दावा checklist में है पर हर row में हर column भरा है या नहीं, QA ने row-by-row verify नहीं किया (table cells बहुत लंबे हैं); Pantone आदि counts edition-निर्भर हैं (part खुद contradiction में दर्ज करता है) |
| **4. Formulas** | Part 3 §1–§15 + Appendix A | ✅ PASS | हर formula copy-ready + computed numeric example + "engine में गलती कहाँ" — gamma, XYZ, Bradford, Lab/LCh, OKLab/OKLCH, HSL/HSV/HWB, luminance/WCAG, APCA, ΔE76/94/CMC/CIEDE2000/ΔEOK, gamut mapping, max-chroma/cusp, chroma-vs-lightness-vs-clip, alpha, color-mix, CVD (Brettel/Viénot/Machado + severity matrices Appendix में)। Golden table + engine actual output §16, deviations file+line §17 | Spec-text के literal golden values transcribe नहीं हुए (UNKNOWN §19.1); Machado intermediate matrices secondary transcription हैं; Brettel के implementation constants नहीं दिए |
| **5. Ramp compare** | Part 4 §3–§5 | ✅ PASS | 12+ systems compare evidence के साथ (Radix, Tailwind, Material, Ant, Leonardo, Carbon, Atlassian, Polaris, Fluent, Spectrum, Primer + Open Color/Bootstrap/Apple HIG); verdict curve numbers §5.2–5.3 में (4 mode ladders + text bands + 2 bells) + migration cost §5.4 | Tailwind/Ant/Polaris/Open Color के official primary pages direct verify नहीं (UNKNOWN §11.1 — तीसरे round से pending); recommended numbers heuristic हैं, validated नहीं |
| **6. Contrast contracts** | Part 4 §6 | ✅ PASS | Guarantee/advisory/warning-only pair table §6.4 वजह के साथ; yellow focus solving §6.5 (तीन परतें); forced-colors + prefers-contrast + dark+increased §6.6; WCAG thresholds/exemptions/rounding exact; APCA thresholds + status + license | Forced-colors block adapter CSS में है या नहीं verify नहीं (UNKNOWN §11.5); chart marks 3:1 measure नहीं हुआ; alpha-pin composite छेद खुला है |
| **7. CVD + dataviz** | Part 5 §2–§3 | ⚠️ PARTIAL | Prevalence sourced numbers, Machado/Brettel/Viénot accuracy+सीमा, semantic separation ΔE floor 0.07 का तर्क + Okabe-Ito benchmark 0.076, lightness separation ΔL 0.08–0.10, categorical/sequential/diverging/heatmap/chart rules numbers के साथ, ordering + brand-in-chart | **पूरी file Roman Hindi में है — भाषा नियम का सीधा उल्लंघन** (देवनागरी अक्षर = 0, बाक़ी parts में 9,000–14,600)। Sequential/diverging generator code में है ही नहीं, सिर्फ़ rules हैं। 0.07 threshold heuristic है, primary proof नहीं |
| **8. Tokens/DTCG/exports** | Part 5 §4–§5 | ✅ PASS (भाषा नोट ऊपर) | DTCG 2025.10 exact schema, resolver, MUI official alpha values, Tailwind v4 `@theme` dark strategy, Style Dictionary pipeline + सीमा, naming grammar compare, versioning/governance; हर export का parse-valid example §5.1–5.9 + JSON.parse validation result §5.10 | MUI dark official exact values re-verify pending; Style Dictionary v5 की exact सीमा UNKNOWN; component layer आज है ही नहीं (सिर्फ़ प्रस्ताव) |
| **9. Print/P3/HDR/CSS5** | Part 6 §2 | ✅ PASS | CMYK naive vs ICC, rich black, TAC/TIL, print adapter design (future), P3 sRGB-first strategy + dual export, HDR draft status, CSS Color 5 feature-by-feature adopt/wait/never §2.4 | TAC limits और CSS5 browser versions secondary sources पर हैं; ICC profile bundle license UNKNOWN |
| **10. Engine/test contracts** | Part 6 §3 | ✅ PASS | Canonical object, conversion graph, solver bounds जाँच, caching/determinism/pin invariance, diagnostics/fix design, property/golden/tolerance contracts, performance measured (build ~32 ms, build+validate 66–84 ms, adapters ~10 ms, tests 118/118 in 106 s, property 1,000 seeds 102.3 s) | CPU profile नहीं लिया गया — "repair-scan सबसे बड़ा हिस्सा" संभावना है, दावा नहीं (part खुद कहता है); cache thrash UNKNOWN |
| **Monorepo vs frontend structure** | Part 6 §4 | ✅ PASS | Founder simplicity criterion सबसे ऊपर रखा; 4 options (6-part monorepo / src-engine / CEO lean 2-part `packages/engine`+`apps/studio` / single-package `lib/`+`src/`); बड़ी companies का evidence (Radix Colors, Primer primitives, Spectrum tokens, Material utilities, Leonardo — सब single package + website); exact folder tree, migration cost (50 imports / 14 files गिनकर) | `exports`/`sideEffects`/tree-shaking के citations secondary blogs हैं, Node/npm official docs नहीं; "बड़ी companies ऐसा करती हैं" से "हमारे लिए यही best है" inference है, direct proof नहीं — पर Founder criterion पर तर्क मज़बूत है |
| **Current-system decisions** | हर part में | ✅ PASS | हर part में correct/partially/wrong + migration cost: Part 1 §4 (13 फ़ैसले), Part 2 §11, Part 3 §17 (deviations file+line), Part 4 §7 scorecard (31 decisions), Part 5 §6 (exports table), Part 6 §1.3 | Migration costs ज़्यादातर "छोटा/medium/बड़ा" शब्दों में हैं, घंटों/दिनों में नहीं — सिर्फ़ Part 6 ने imports गिने। एक जगह सारे costs का consolidated क्रम सिर्फ़ Part 5 §6 में है, पूरे round का नहीं (यह §8 में QA ने बनाया है) |

**Checklist ईमानदारी:** parts के अपने checklists में कुल 95 `[x]` और 9 `[ ]` हैं। खुले `[ ]` सही जगह हैं (Part 3 spec-golden UNKNOWN, Part 4 UNKNOWN list, Part 5 Machado matrices/Brettel/sequential-generator/MUI-dark, Part 6 restructure/P3-fix/docs-sync)। कोई part अपना अधूरा काम `[x]` नहीं दिखाता — यह round की सबसे अच्छी बात है।

---

## 2. Citation audit — सामान्य हालत

| Part | Lines | URL mentions | Unique URLs | UNKNOWN mentions | हालत |
|---|---|---|---|---|---|
| Part 1 | 433 | 211 | 66 | 24 | सबसे घना citation; पर secondary ज़्यादा (Wikipedia, LibreTexts, blogs) |
| Part 2 | 329 | 193 | 49 | 21 | घना; browser-support दावे secondary (talkingtech, hongkiat आदि) |
| Part 3 | 1135 | 39 | 13 | 7 | पतला — पर यहाँ दावे ज़्यादातर computed/engine-measured हैं, URL की जगह गणना सबूत है। ठीक है, पर "हर factual claim cited" का दावा इस part पर शब्दशः सच नहीं |
| Part 4 | 674 | 51 | 25 | 10 | Official system docs अच्छे; Tailwind/Ant/Polaris primary ग़ायब |
| Part 5 | 1131 | 54 | 27 | 11 | DTCG/MUI/Tailwind official अच्छे; dataviz rules के कुछ citations कमज़ोर (spatialworkflow, scifigure blog-type) |
| Part 6 | 729 | 37 | 24 | 8 | सबसे पतला; monorepo/package दावे secondary blogs पर |

**नतीजे point-wise:**

1. **हर factual claim cited?** — नहीं, शब्दशः नहीं। Part 1–2 में लगभग हर claim के साथ URL है। Part 3–6 में code-measured numbers (file+line, measured output) citation की जगह लेते हैं — यह जायज़ सबूत है, पर brief का "हर claim cited" वहाँ "हर claim या तो cited या measured" बन जाता है। यह फ़र्क़ round में कहीं घोषित नहीं है।
2. **महत्वपूर्ण claims पर 2 sources?** — आंशिक। WCAG/APCA/DTCG/OKLab जैसे बड़े दावों पर 2+ sources मिलते हैं (और parts एक-दूसरे को दोहराते हैं)। पर कई महत्वपूर्ण दावे single secondary source पर हैं: Apple HIG (spookylab सार), Tailwind v4 OKLCH (useuix blog), contrast-color Baseline (talkingtech/hongkiat), TAC limits (ctppress blog), package.json tree-shaking (तीन blogs)।
3. **Numbers sourced/calculated?** — हाँ, यह round की ताक़त है। Part 3 के सारे examples computed हैं, Part 4–6 के numbers engine चला कर measure किए गए हैं। QA ने 6 numbers दोबारा compute किए — सब match (§4)।
4. **Draft status plain?** — हाँ। CSS Color 4 = Candidate Recommendation (Recommendation नहीं), Color 5 = Working Draft, Color HDR = Working Draft, WCAG 3 = Working Draft + algorithm TBD, DTCG = Final Community Group Report (W3C Standard नहीं), APCA = advisory only — हर part में एक ही भाषा, कोई part draft को standard नहीं कहता।
5. **तारीख़ का ख़तरा:** कई sources 2026 की बाद की तारीख़ों वाले हैं (draft listings, Dec 2026 blogs) जबकि round की तारीख़ 2026-12-24 है। Part 1 ने यह नोट किया है, बाक़ी parts ने नहीं। Search-index की तारीख़ें आगे की हो सकती हैं — इन citations को "उस दिन का draft listing" समझना चाहिए, production सच नहीं।
6. **Existing docs की हालत:** `BLUEPRINT.md` और `docs/architecture.md` में **0 URLs** हैं — उनके दावे uncited हैं। `research-notes.md` (43 unique URLs) और `color-science-spec.md` (26) बेहतर हैं, पर spec में stale numbers हैं जो इस round ने पकड़े (104 vs 208 contracts, HC gate, parse coverage)। Docs sync अभी बाक़ी है (Part 6 checklist में खुला है)।

---

## 3. Citation sample — 10 claims web पर verify किए

| # | Claim (कहाँ) | QA जाँच | नतीजा |
|---|---|---|---|
| 1 | CSS gamut mapping JND = ΔEOK 0.02, clip-acceptance (Part 1 §0.1, Part 3 §10) | W3C csswg archive + spec-आधारित sources: `let JND be 0.02`, epsilon 0.0001, clip तभी return जब E < JND | ✅ **सही** — algorithm और constants दोनों match |
| 2 | DTCG resolver `version` का एकमात्र valid value `2025.10` (Part 5 §0.7, C1) बनाम Part 1 का "UNKNOWN, schema से re-verify" | Terrazzo resolver guide: "There's only one valid version: `2025.10`" + DTCG 2025.10 Final CG Report 2025-10-28 की पुष्टि | ✅ **Part 5 सही, Part 1 पुराना** — UNKNOWN बंद होना चाहिए (§7.1) |
| 3 | `contrast-color()` Baseline Newly Available Apr 2026, Safari 26 / Firefox 146 / Chrome-Edge 147, सिर्फ़ black/white (Part 2 §0.4) | कई स्वतंत्र sources (css.dev/MDN-data, talkingtech, hongkiat, web-features): वही versions, Baseline date 2026-04-10 | ✅ **सही** — पर Part 2 के अपने citations secondary थे; claim सच निकला, citation कमज़ोर था |
| 4 | HCT tone difference 40 ⇒ ≥3.0, 50 ⇒ ≥4.5 "guarantee" (Part 2 §1.1) बनाम "अंदाज़ा, कभी 4.48" (Part 1 C7, Part 4 C4) | Material का अपना code comment "guarantees" कहता है; पर QA recompute: tone 50 vs 100 = **4.4836:1** (§4) — 4.5 से नीचे | ⚠️ **Part 1/4 सही, Part 2 ग़लत दिशा में** — Material का दावा शब्दशः है पर गणित किनारे पर fail है; "guarantee" कहना ग़लत होगा (§7.2) |
| 5 | APCA WCAG 3 draft से हटा, algorithm "yet to be determined" (Part 1 §2, Part 4 §6.3) | WCAG 3 Working Draft (2026-09-10) के सार: draft में APCA का नाम नहीं, placeholder "@@[contrast measure to be determined]" | ✅ **सही** |
| 6 | Tailwind v4 (2025-01-22) default palette OKLCH, कुछ steps sRGB से बाहर (Part 1 §2.1) | Tailwind v4.0 announcement का सार + palette data: red-500 आदि OKLCH, कई steps out-of-sRGB | ✅ **सही** — पर primary Tailwind page Part 4 में अब भी direct verify नहीं हुआ |
| 7 | Machado tritan matrices हैं पर authors का tritanopia claim नहीं (Part 3 §19.5, Part 5 §2.2) | DaltonLens review उद्धरण + स्वतंत्र तुलना: authors ने tritanopia model करने से परहेज़ किया, tritanomaly approximation है | ✅ **सही** — "approximate" label ज़रूरी है, round सही कहता है |
| 8 | Radix text steps 11/12 की guarantee APCA Lc 60/90 on step 2, WCAG नहीं (Part 4 §3.1) | कई sources Radix का यही बयान दोहराते हैं; एक test में amber pair WCAG AA पर 4.43:1 fail भी मिला | ✅ **सही** — और WCAG से फ़र्क़ असली है |
| 9 | `color-mix()` default space आज oklab है, पुराने draft में lch था (Part 2 contradiction 3) | MDN: default `oklab`, hue method default `shorter hue`, 15 interpolation spaces की सूची match | ✅ **सही** |
| 10 | OKLab Ottosson 2020-12-23, matrices 2021-01-25 update (Part 1 timeline) | कई sources वही तारीख़ें + matrix constants match | ✅ **सही** — Part 1 का "primary page fetch नहीं हुआ" UNKNOWN अब बंद किया जा सकता है, तारीख़/ constants दो+ sources से पक्के हैं |

**Score: 8/10 पूरी तरह सही, 1 सही-पर-कमज़ोर-citation (#3), 1 में part ग़लत दिशा में (#4)।** कोई fabricated citation नहीं मिला। सबसे बड़ा citation-risk fabrication नहीं, **secondary-source पर टिके बड़े दावे** हैं (Apple, Tailwind primary, TAC, package.json)।

---

## 4. Numeric spot-check — 6 claims Python से recompute

| # | Claim | Recompute | नतीजा |
|---|---|---|---|
| 1 | `#767676` on white WCAG AA pass 4.5422, `#777777` fail (Part 2 §10, Part 3 §19.4) | 4.5422 और 4.4781 | ✅ exact match |
| 2 | `#FACC15` on white ≈ 1.53:1 (Part 4 §6.5 yellow focus) | 1.5314 | ✅ match |
| 3 | HCT tone 50 vs 100 किनारे पर 4.48:1, tone 60 vs 100 ≈ 3.17 (Part 1 C7 / Part 4 C4) | 4.4836 और 3.1700 | ✅ match — "50 = 4.5 guarantee" गणित में ग़लत है |
| 4 | Bradford matrix pair का round-trip error ~1.6e-7, research-notes का "~1e-4" बढ़ा-चढ़ा (Part 3 §3) | max \|P−I\| = 1.62e-7 | ✅ match — Part 3 सही, notes ग़लत |
| 5 | Blue non-monotonic: OKLCH (L 0.452014, C 0.313214, h 264.052) gamut में है पर C 0.28–0.30 बाहर, इसलिए `maxChroma` 0.265592 ग़लत लौटाता है (Part 3 §0/§11) | C 0.20 in, 0.265592 in (R≈0), 0.28 out (R −0.0006), 0.30 out, 0.313214 in (0,0,1), 0.32 out | ✅ **proof सही** — ray बाहर जाकर फिर अंदर आती है, binary search का assumption टूटता है। यह round की सबसे महत्वपूर्ण खोज है |
| 6 | Alpha 0.5 HEXA में 128/255 = 0.50196 (Part 2 §10) | 128/255 = 0.50196 | ✅ match |

**Score: 6/6।** Numbers invent नहीं किए गए हैं — जहाँ number है, वहाँ गणना या measurement है।

---

## 5. Merged contradictions log — सारे parts एक जगह, कौन सही

| # | टकराव | कहाँ-कहाँ | QA फ़ैसला — कौन सही |
|---|---|---|---|
| M1 | DTCG resolver `version`: `2025-10-01` / `2025-11-01` / `2025.10` | Part 1 C1 (UNKNOWN), Part 5 C1 (बंद), spec §8.1 | **Part 5 सही** — एकमात्र valid `2025.10` (§3 #2)। Part 1 का UNKNOWN और spec का झगड़ा बंद करो |
| M2 | HCT tone-फ़र्क़ "guarantee" बनाम "अंदाज़ा" | Part 2 §1.1 (guarantee), Part 1 C7 + Part 4 C4 (अंदाज़ा) | **Part 1/4 सही** — tone 50 vs 100 = 4.4836 < 4.5 (§4 #3)। Material का शब्द "guarantee" है, गणित नहीं |
| M3 | "Semantic anchors never moved" बनाम code का ±5° nudge | Part 1 C3, Part 4 C1/D7, spec §11 | **Code सच है, दावा झूठा है** — या nudge हटाओ या दावा बदलो। QA राय: nudge रखो (collision से बचाव), दावा ईमानदार करो |
| M4 | Alpha compositing: "linear light में सही" बनाम engine/browser gamma composite | Part 2 §1.1, Part 3 §13/§19.2, spec §4.5 | **दोनों अपने नाम के साथ सच** — physics linear, rendered सच gamma। Spec की एक-तरफ़ा भाषा ग़लत है |
| M5 | Bradford round-trip "~1e-4 inexact" बनाम computed 1.6e-7 | research-notes §1.5, Part 3 §19.1 | **Part 3 सही** (§4 #4)। Notes का number ठीक करो |
| M6 | CSS Color 4 का status: DTCG text "Working Draft" बनाम असल Candidate Recommendation (Draft) | Part 2 contradiction 1, Part 1 §2.3 | **CR सही है**, DTCG का text stale है। "Ship होना ≠ standard होना" — Part 1 C6 की भाषा ही सही बयान है |
| M7 | `contrast-color()` किस module में: Color 5 draft बनाम Color 6 draft | Part 2 contradiction 2, Part 6 §5.3 UNKNOWN 2 | **खुला** — feature ship है (Baseline Apr 2026, §3 #3), module का घर draft में हिल रहा है। Engine के लिए फ़र्क़ नहीं पड़ता: fallback के साथ progressive enhancement |
| M8 | `color-mix()` default: पुराना draft lch बनाम आज oklab; sum=0 पर invalid बनाम alpha-0 mix | Part 2 contradiction 3, Part 3 §19.3 | **आज का draft (oklab) सही** (§3 #9)। Sum=0 वाला व्यवहार implement करते समय उस दिन का draft फिर check करो — Part 3 की चेतावनी सही है |
| M9 | APCA Lc thresholds बनाम WCAG legal gate (`#767676` AA pass, APCA body-minimum से नीचे) | Part 1 C4, Part 3 §19.4, Part 4 C3/C8 | **दोनों अपने system में सच, gate सिर्फ़ WCAG** — तीनों parts सहमत हैं, यह contradiction नहीं, सीमा है |
| M10 | Machado tritan matrix मौजूद बनाम authors का claim नहीं | Part 3 §19.5, Part 5 C3 | **Matrix है, दावा नहीं** (§3 #7) — tritan warning-only रखो, gate protan/deutan पर (Part 5 की राय QA मानता है) |
| M11 | Categorical lightness "तक़रीबन बराबर" (spec §7.4) बनाम code के 3 L bands | Part 5 C2/D3 | **Code सही, spec पुरानी** — CVD पहचान के लिए lightness separation ही असली fix है |
| M12 | मशहूर palettes (Tol) बनाम हमारा 0.07 gate fail | Part 5 C3 | **Tritan का weight ज़्यादा है** — M10 के साथ जोड़कर देखो: tritan warning-only होते ही Tol का हाल समझ आता है |
| M13 | MUI contrastText: convention white बनाम हमारा max-ratio गहरा text | Part 5 C4 | **Number हमारे हक़ में, convention MUI के** — असली हल solid गहरा करना (semantic L ladder) है, तब दोनों ख़ुश |
| M14 | `surface` का मतलब: CSS neutral-1 बनाम DTCG/MUI neutral-2 बनाम Material neutral-1 | Part 5 C5/D11 | **एक canonical मतलब तय करो** — Part 5 की सलाह (background=1, surface=2) QA मानता है; Material mapping अलग रहे तो note लिखो |
| M15 | Tailwind dark: notes का `@theme inline` बनाम code का var-remap | Part 5 C6/D18 | **Code वाला रखो + `@custom-variant` जोड़ो** — आज `dark:` variant टूटा है, यह bug है |
| M16 | Contracts/adapters गिनती: spec "104 contracts / 12 adapters / HC gate नहीं" बनाम code 208 / 13 / HC gate है | Part 4 §8, Part 6 §5.2, README "98 tests" बनाम 118 | **Code सच है, docs stale हैं** — architecture.md इस मामले में सही है। Docs sync एक अलग round माँगता है |
| M17 | `gamut:'display-p3'` option बनाम cusp हमेशा sRGB से | Part 6 §5.2.3, Part 2 §11 (P3 आधा-सही) | **P3 mode आधा सच है** — option है, solver उसका पूरा फ़ायदा नहीं उठाता। या fix करो या label ईमानदार करो |
| M18 | Harmony: Schloss & Palmer similarity बनाम contrast-preference दावे | Part 1 C2 | **Peer-reviewed पक्ष मज़बूत** — harmony heuristic label ही सुरक्षित है, gate कभी नहीं |
| M19 | CIEDE2000 का साल: नाम 2000 / CIE Publ. 142-2001 / standard 2013 | Part 1 C5 | **तीनों अलग घटनाएँ** — एक साल लिखना भ्रामक है, spec ठीक करो |
| M20 | Warm/cool rating मज़बूत बनाम thermal comfort असर कमज़ोर | Part 1 C8 | **दोनों सच, अलग सवाल** — mood heuristic ठीक, gate नहीं |
| M21 | Blueprint "1,000 seeds/PR" बनाम measured 102 s | Part 6 §5.2.7 | **दोनों एक साथ सच नहीं रह सकते** — या sweep parallel/तेज़ करो या PR संख्या घटाओ। फ़ैसला Founder का |
| M22 | CIE94 reference chroma C1 बनाम geometric mean; achromatopsia gray के दो जवाब; WCAG threshold 0.03928 बनाम 0.04045 | Part 3 §19.6–19.8 | **Implementation चुनाव लिखना ज़रूरी है** — engine जो करता है वही document करो, नाम एक रखो |
| M23 | Figma में OKLCH native है या नहीं | Part 2 contradiction 4 + UNKNOWN 3 | **खुला** — primary help page स्पष्ट नहीं, secondary guides हाँ कहते हैं। Figma export का दावा इसी पर टिका है, primary verify ज़रूरी |
| M24 | Pantone/RAL/NCS counts हर source में अलग | Part 2 contradiction 5 | **Edition-निर्भर है** — कोई एक number claim मत करो, library licensed data है |

---

## 6. Merged UNKNOWN list — deduplicated, वजह के साथ

कुल 6 parts में ~45 UNKNOWN entries थीं; duplicate हटाकर असली खुले सवाल ये हैं:

**A. Primary source नहीं मिला (verify करना बाक़ी है)**
1. Apple HIG / Microsoft Fluent generation गणित का primary विवरण (Part 1) — secondary सार ही है।
2. Tailwind / Ant / Polaris-current / Open Color के official primary pages (Part 4) — तीसरे round से pending, अब बंद करना चाहिए।
3. Figma variables में OKLCH native storage (Part 2) — export दावे के लिए ज़रूरी।
4. APCA license का exact current text (Part 4) — advisory package से पहले कानूनी पढ़ाई ज़रूरी।
5. CSS Color 5 / contrast-color browser versions MDN/caniuse primary से (Part 6) — claim सच निकला (§3 #3) पर citation अब भी secondary है।
6. MUI dark official exact alpha values, Material 3 role list current version, Apple `.colorset` Xcode compile verify (Part 5)।
7. Style Dictionary v5 में DTCG 2025.10 color+resolver की exact सीमा (Part 5) — version pin करके test करना होगा।

**B. Data/माप मौजूद नहीं है (research से नहीं, measurement से बंद होगा)**
8. Cusp की पूरी 360° table sRGB/P3 (Part 1) — engine को अपने numeric खोज से बनानी चाहिए, और Part 3 के blue bug के बाद वह खोज पहले ठीक करनी होगी।
9. Blue के बाहर OKLCH chroma ray कहाँ-कहाँ non-monotonic है (Part 3) — पूरे hue circle का scan `maxChroma` fix से पहले चाहिए।
10. Helmholtz–Kohlrausch सटीक B:L numbers, hue torsion की मापी मात्रा per hue, Bezold–Brücke invariant wavelengths (Part 1) — दिशा पक्की, table नहीं।
11. Recommended ladder/bell/band numbers का validation (Part 4) — 1,000-seed run + visual test के बिना heuristic ही रहेंगे; adjacent ΔEOK ≥ 0.02 हर hue/mode में मिलेगा या नहीं, पता नहीं।
12. Semantic lightness ladder के exact L numbers (Part 5) — solver contracts के साथ solve करके ही पक्के होंगे।
13. Categorical pool बड़ा करने से n=8 pass rate (Part 5), Brettel-vs-Machado का हमारे palette पर असली फ़र्क़ (Part 5), chart marks का असली 3:1 ratio (Part 4)।
14. `maxChromaCache` thrash और repair-scan CPU profile (Part 6) — measure किए बिना optimization दावा नहीं।

**C. Spec/draft अधूरा है (हमारे हाथ में नहीं)**
15. CSS Color 4 spec-text के literal golden values transcription (Part 3) — यह हमारे हाथ में है, बस किया नहीं गया; "spec golden vectors" दावा इससे पहले मत करो।
16. Machado intermediate severity matrices primary transcription (Part 3/5) — secondary से लिए हैं, severity-1.0 match करता है, बाक़ी rows verify नहीं।
17. Brettel implementation-ready constants (Part 3) — DaltonLens (MIT) से attribution के साथ लेना होगा।
18. CSS Color 5 final रूप, HDR module CR कब होगा, WCAG 3 algorithm, APCA भविष्य/license बदलाव (Part 2/3/6) — draft है, इंतज़ार ही जवाब है।
19. 2025–26 में कोई नया perceptual standard (Part 1) — सबूत नहीं मिला, "नहीं है" का दावा भी नहीं किया गया। सही ईमानदारी है।

**D. Product/कानूनी फ़ैसले (Founder के)**
20. Library का final नाम + npm availability, CJS चाहिए या ESM-only (Part 6)।
21. ICC profiles bundle करने का license (Part 6) — print adapter से पहले।
22. Semantic anchor numbers (150/80/27/217) का optimum (Part 1) — convention से मेल है, मापा optimum नहीं; Founder फ़ैसला ही रहेगा।
23. Harmony threshold, unique-hue angle, CVD 0.07 / collision 15°+0.14 thresholds का primary proof (Part 1/4/5) — ये heuristic हैं और रहेंगे; label ईमानदार रखना ही हल है।
24. Pantone/HKS/DIC/Toyo current library values (Part 2) — proprietary licensed data, engine claim नहीं करेगा।
25. Acquired CVD की असली prevalence, alpha-pin composite छेद का आकार, forced-colors block adapter में है या नहीं, studio UI में heuristic labels हर जगह हैं या नहीं (Part 4/5) — live check से बंद होंगे।

**बंद किए जा सकने वाले UNKNOWN (QA ने verify किया):** Ottosson तारीख़/constants (Part 1 #1 — §3 #10), DTCG resolver version (Part 1 C1 — §3 #2)। ये दोनों अब UNKNOWN नहीं रहने चाहिए।

---

## 7. Cross-part conflicts — parts आपस में टकराते हैं, QA resolution

| # | टकराव | Resolution (QA राय) |
|---|---|---|
| 7.1 | **DTCG version:** Part 1 UNKNOWN कहता है, Part 5 बंद कहता है | Part 5 जीता (§3 #2)। Part 1 + spec का UNKNOWN हटाओ |
| 7.2 | **HCT guarantee:** Part 2 "guarantee है अंदाज़ा नहीं", Part 1/4 "अंदाज़ा है" | Part 1/4 जीते (§4 #3)। Part 2 की वह line ठीक करो — validator exact measure ही करेगा |
| 7.3 | **Storage का रूप:** Part 2 कहता है storage OKLab rectangular (L,a,b) हो, Part 6 canonical object और Part 4/5 solver OKLCH-centric हैं | टकराव असली है पर छोटा है: authoring/solver OKLCH रहे, **storage/serialization में hue `number \| null`** (powerless = null, 0 कभी नहीं) — Part 2 की शर्त वाली राह। पूरा rectangular migration ज़रूरी नहीं, powerless-hue bug fix ज़रूरी है |
| 7.4 | **Semantic solid lightness:** Part 4 solid को cusp bounds में रखता है (light clamp 0.52–0.62, सारे solids L≈0.61–0.62), Part 5 कहता है CVD के लिए solids में ΔL 0.08–0.10 का ladder चाहिए | **दोनों एक साथ नहीं चल सकते** — यही round का सबसे बड़ा अनसुलझा design टकराव है। QA राय: Part 5 जीते, क्योंकि warning–danger deutan ΔEOK 0.010 measured सच है; पर इसका मतलब Part 4 के solid bounds, bell और on-solid contracts सब दोबारा solve होंगे। एक ही round में, आधा-आधा नहीं (Part 5 की चेतावनी सही है) |
| 7.5 | **Categorical default:** Part 5 default 8→7 और n≥10 का दावा हटाना कहता है, Part 4 chart marks पर 3:1 gate माँगता है | दोनों साथ लागू करो: default 7 + pool बड़ा + bg contrast filter (Part 5 D4: कुछ marks 2.74–2.91:1 हैं, gate fail होंगे)। सिर्फ़ default घटाना काफ़ी नहीं |
| 7.6 | **Curve numbers:** Part 4 नई ladders/bells/bands देता है, Part 5 semantic L ladder अलग से माँगता है, Part 1 anchors ±5° nudge पर फ़ैसला माँगता है | तीनों बदलाव एक ही solver round में करो, वरना snapshot तीन बार बदलेगा और user को तीन बार diff दिखाना पड़ेगा। क्रम §8 में है |
| 7.7 | **CSS Color 5 अपनाना:** Part 1 "core में नहीं, progressive enhancement", Part 2 contrast-color "अभी न use करना सही", Part 6 feature-wise adopt/wait/never | असल में सहमति है, भाषा अलग है। Part 6 की feature-wise table ही canonical रखो |
| 7.8 | **P3:** Part 2 "आधा-सही, explicit P3 block नहीं", Part 6 "sRGB-first, P3 enhancement + cusp bug" | सहमति है। पहले cusp bug fix (Part 6 §1.3), फिर P3 export block — उल्टा क्रम ग़लत होगा |
| 7.9 | **भाषा:** Part 5 Roman Hindi, बाक़ी देवनागरी | Part 5 को देवनागरी में बदलना होगा या Founder से छूट लेनी होगी। QA राय: बदलो — round एक document set है, पाठक एक है |
| 7.10 | **Saturation:** सिर्फ़ Part 1 में note है | बाक़ी parts के लिए §9 में QA ने saturation statement लिखा है, पर हर part का अपना note होना चाहिए था — अगले round का नियम बनाओ |

---

## 8. Final top-10 fixes — priority, proof, migration cost

| # | Fix | Proof (क्यों पहले) | Migration cost |
|---|---|---|---|
| 1 | **`maxChroma`/cusp non-monotonic bug fix** — blue क्षेत्र में binary search ग़लत जवाब देता है, solver का cusp उसी पर बना है | Part 3 §11 + QA recompute §4 #5: C 0.313214 gamut में है, `maxChroma` 0.265592 लौटाता है। यह गणित की नींव है — इसके ऊपर बने सारे ramp numbers blue में संदिग्ध हैं | **Medium** — पहले पूरे hue circle का scan (UNKNOWN B9), फिर search algorithm बदलो, golden tests update। API नहीं बदलेगा |
| 2 | **Focus + placeholder + own-3 contracts जोड़ो** | Part 4 §6.4: focus ring का कोई contract नहीं (WCAG 2.4.7+1.4.11 का सीधा छेद), placeholder exempt नहीं है फिर भी नाम नहीं, step 11 on own-3 पास संयोग से है guarantee से नहीं | **छोटा** — validator में ~10 contracts; कुछ seeds पर नए fail आ सकते हैं, solver repair बढ़ाना होगा |
| 3 | **Dark text band solving** — step 11/12 को सिर्फ़ minimum नहीं, band में रखो | Part 4 measured: dark step 11 ratio ~10.3–11.0 (target 4.5), step 12 ~15–16 — hierarchy मरी हुई है। Light ठीक है, dark WRONG है | **Medium** — repair function में ऊपरी सीमा, property tests, dark दिखने में बदलेगा (यही मक़सद है) |
| 4 | **Semantic CVD lightness ladder** — solids को एक L पर मत रखो, confusable pairs में ΔL 0.08–0.10 | Part 5 measured: warning–danger deutan ΔEOK **0.010** (threshold 0.07 से 7 गुना नीचे), success–info tritan 0.026। "CVD-safe semantic" दावा आज झूठा होगा | **बड़ा** — सारे solids के L बदलेंगे, contrast contracts दोबारा solve, हर snapshot बदलेगा। Fix #3 और #6 के साथ एक ही round में करो (§7.6) |
| 5 | **Categorical ईमानदारी** — default 7, n≥10 पर warning/रोक, `passes=false` CSS में भी दिखाओ, bg 3:1 filter | Part 5 measured: default seed पर ही categorical 8 fail (0.0603 < 0.07) फिर भी बिना warning export होता है; n=10/12 पर 0/12 pass फिर भी API allow करती है; कुछ marks bg पर 2.74:1 | **छोटा** (default+warning) से **medium** (pool+filter)। Sequential/diverging generator अलग बड़ा काम है, बाद में |
| 6 | **Ladder/bell आकार** — adjacent ΔEOK ≥ ~0.02, step 9 सबसे pure (bell 9>10 उल्टा ठीक करो), text chroma cap | Part 4 measured: step 1→2 ΔEOK 0.013–0.020 (JND से नीचे, दो steps एक जैसे), 7→8 और 10→11 पर jump 0.13–0.28। Bell में step 10 > step 9 chroma — Radix में 9 सबसे pure है | **छोटा** — दो tables + snapshot update; पर recommended numbers heuristic हैं, 1,000-seed run से validate करके ही final करो |
| 7 | **Powerless hue + parser clamp fix** — achromatic hue `null`, `color()` channels clamp हटाओ, hex fallback line CSS में | Part 2 §1.3: h=0 interpolation को red की ओर खींचेगा; channel clamp wide-gamut data चुपचाप काटता है; spec खुद hex fallback कहता है, adapter नहीं करता | **छोटा–medium** — type बदलाव + formatter `none` + tests; clamp हटाना छोटा है |
| 8 | **Token canonical list + adapter fixes** — `surface` एक मतलब, DTCG semantic पूरा, Tailwind `@custom-variant`, MUI alpha/tonal/paper क्रम, plain JSON `version` | Part 5 D11–D26: एक नाम दो मतलब, DTCG में सिर्फ़ 16 alias, Tailwind `dark:` टूटा है, MUI `light` grey-brown है (`#a68958`), paper default से गहरा (elevation उल्टा) | **छोटा–medium** हर एक — पहले छोटे (variant, version), फिर medium (CSS alias-var, MUI, DTCG semantic) |
| 9 | **Structure migration `lib/` + `src/`** — 6-part monorepo से single package | Part 6 §4: सब packages एक version, एक साथ release — अलग packages का फ़ायदा शून्य, लागत पूरी। Founder criterion पर (d) जीतता है; बड़ी color libraries (Radix Colors, Leonardo, Material utilities) यही आकार रखती हैं | **एक focused round** — moves + 50 import edits / 14 files + config merge + docs sync। Logic एक line नहीं बदलेगा; verification: वही 118 tests + studio build + `npm pack --dry-run` + CLI exit 0 |
| 10 | **Docs sync + दावे ईमानदार करो** — spec/README/architecture के stale numbers (208 contracts, 13 adapters, 118 tests, HC gate), "anchors never moved" दावा, HCT guarantee line, DTCG UNKNOWN बंद, Part 5 देवनागरी | Part 4 §8 + Part 6 §5.2 + QA §3/§7: docs आज code से झूठ बोल रहे हैं; अगली research brief भी code से sync नहीं था (Part 4 D4–D6) — यही ग़लती दोहराएगी अगर docs नहीं सुधरे | **छोटा** — लिखने का काम है, code नहीं। पर fix #1–#9 के बाद एक बार फिर करना होगा, इसलिए क्रम में आख़िरी, महत्व में नहीं |

**क्रम की चेतावनी:** Fix #1 (गणित नींव) सबसे पहले, क्योंकि #3/#4/#6 के numbers उसी cusp पर टिके हैं। #3+#4+#6 एक ही solver round में (एक snapshot बदलाव)। #9 (structure) इनसे अलग round में — structure और logic एक साथ बदलना debugging को असंभव बना देगा।

---

## 9. Saturation statement

- **जहाँ saturation आया:** इतिहास की तारीख़ें/व्यक्ति (Part 1 — तीन-चार sources के बाद वही दोहराव), theory effects की परिभाषाएँ (Pridmore classification के बाद), CSS Color 4/5 का draft दर्जा, WCAG/APCA की स्थिति, DTCG 2025.10 का रूप, OKLab matrices — इन पर नए sources नया तथ्य देना बंद कर चुके हैं। QA के 10 citation checks में भी यही दिखा: वही तथ्य हर जगह दोहराए गए, कोई नया विरोध नहीं आया।
- **जहाँ saturation नहीं आया:** (1) cusp की पूरी 360° table और non-monotonic क्षेत्र का पूरा scan — यह search से नहीं, अपने measurement से आएगा; (2) Helmholtz–Kohlrausch B:L और hue torsion की मापी मात्राएँ — primary data इस round में नहीं मिला; (3) Apple/Microsoft generation गणित और Tailwind/Ant/Polaris primary pages — खोले ही नहीं गए, saturation का सवाल ही नहीं; (4) recommended curve/threshold numbers का validation — heuristic प्रस्ताव हैं, user/property test के बिना पक्के नहीं होंगे; (5) APCA license का exact text और Figma OKLCH storage — एक-एक primary page खोलने से बंद होंगे।
- **कुल मिलाकर:** round अपने सवालों के जवाब के लिए saturated है — आगे की web research से नया तथ्य कम ही आएगा। बचे हुए सवाल research के नहीं हैं: **measurement के हैं** (scan, property run, visual test), **primary page खोलने के हैं** (Apple, Tailwind, APCA license, Figma), और **Founder फ़ैसलों के हैं** (नाम, CJS, anchors, 1,000-seed/PR)। अगला round research का नहीं, fix + verify का होना चाहिए।

---

## 10. QA का अंतिम शब्द point-wise

1. **क्या सही है:** गणित (6/6 recompute match), draft दर्जे की ईमानदारी, UNKNOWN को UNKNOWN कहना, checklist में अधूरा काम `[ ]` दिखाना, code को brief से ऊपर रखना।
2. **क्या ग़लत है:** Part 5 की भाषा, Part 2 की HCT guarantee line, Part 1 का बचा हुआ DTCG UNKNOWN, docs के stale numbers, "हर claim cited" का शब्दशः दावा Part 3–6 पर।
3. **क्या अधूरा है:** Phase 2 के numbers, saturation notes (5 parts में ग़ायब), primary pages (Apple/Tailwind/Ant/Polaris/Figma/APCA-license), recommended numbers का validation, semantic ladder बनाम solid bounds का अनसुलझा टकराव (§7.4)।
4. **सबसे बड़ी तीन खोजें:** blue `maxChroma` bug (गणित नींव), semantic CVD collapse 0.010 (दावा ख़तरा), focus contract छेद (WCAG ख़तरा)। ये तीनों अकेले इस round को जायज़ ठहराती हैं।
5. **अगला कदम:** §8 के क्रम से fix round — पहले गणित, फिर contracts, फिर solver एक साथ, फिर structure अलग, docs आख़िर में। Research और मत करो; जो बचा है वह measurement और फ़ैसला है।
