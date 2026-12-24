# Color System — Complete Research Final Report

> **भाषा:** आसान हिंदी (देवनागरी) + English technical terms। Formulas, unit
> नाम, token नाम English/code में। **तारीख़:** 2026-12-24।
> **Team:** 6 research employees (phase-wise) + 1 QA/citation auditor।
> **QA verdict: PARTIAL-PASS** — Phase 1,3,4,5,6,8,9,10 PASS; Phase 2
> PARTIAL (theory numbers ~5/20 में पूरे); Phase 7 content पूरा, मूल
> research Roman Hindi में था — Devanagari रूपांतरण 2026-12-24
> implementation round में पूरा हुआ, इसलिए भाषा विचलन अब बंद है;
> PARTIAL अब सिर्फ़ Phase 2 theory numbers की वजह से है। 10 citation sample: 8/10
> पूरी सही, कोई fabricated citation नहीं। 6 numeric claims recompute:
> 6/6 match। **Research saturated है** — बचे सवाल measurement, primary
> page, या Founder फ़ैसले के हैं; अगला round research का नहीं, fix+verify
> का होना चाहिए।
> मौजूदा research का audit अलग file में है:
> `docs/color-research-audit.md`। Part files: `docs/research-round/`।

---

## 1. Executive verdict — हमारा system कहाँ सही, कहाँ ग़लत

### सही है (proof सहित, रखो)

1. **OKLCH authoring, HEX सिर्फ़ derived export** — HEX sRGB-only है, P3
   हमेशा खोता है, 8-bit quantization (#767676 pass / #777777 fail)।
   Source of truth: OKLab float + alpha, या OKLCH + hue `null`
   (powerless)। (Section 4)
2. **12-step role scale** — 10–16 steps सब बड़े systems में चलते हैं;
   फ़र्क़ role-binding + pair guarantee + dark re-author से पड़ता है,
   तीनों पर हम सही हैं। Count मत बदलो, curve बदलो। (Section 6)
3. **Hue-aware cusp ramp + per-hue dark remap** — yellow cusp L≈0.97,
   blue L≈0.45; एक fixed curve सब hues पर ग़लत होती। (Section 3, 6)
4. **Declared pair graph, WCAG 2.2 gate, APCA advisory-only** — WCAG 3
   Working Draft है, algorithm "yet to be determined", APCA license
   web-content तक सीमित। Gate बनाना ग़लत होता। (Section 7)
5. **DTCG 2025.10 + resolver export, flat files साथ में** — status
   ईमानदारी से: Final Community Group Report, W3C Standard नहीं।
   (Section 9)
6. **Zero-dependency engine** — पूरे engine में एक भी external runtime
   dependency नहीं; यही adoption की सबसे मज़बूत proof है। (Section 11)

### ग़लत / आधा-सही है (measured, अंदाज़ा नहीं)

1. **`maxChroma()` blue में ग़लत** — chroma ray non-monotonic है; pure
   blue C 0.313214 gamut में है, engine 0.265592 लौटाता है (~15% कम)।
   Blue cusp भी ग़लत (L 0.49/C 0.288 बनाम असली ~0.452/0.313)।
2. **Dark text hierarchy मरी हुई** — dark step 11 = 10.6–11.0:1,
   step 12 ≈ 16:1 (target 4.5)। "Low-contrast text" dark में है ही
   नहीं; solver सिर्फ़ minimum जानता है, target band नहीं।
3. **Semantic solids CVD में collapse** — light warning–danger deutan
   ΔEOK 0.010, success–info tritan 0.026 (floor 0.07)। सारे solids एक
   ही lightness पर हैं।
4. **Contrast contracts में 3 छेद** — focus ring contract नहीं,
   placeholder contract नहीं, अपनी family के step 3 पर step 11 contract
   नहीं (आज pass सयोग है, guarantee नहीं)।
5. **Categorical default seed पर ही fail** — `#2563eb` पर 8-series min
   CVD 0.0603 < 0.07, फिर भी बिना warning export; n=10/12 पर 0/12
   pass, API फिर भी 12 allow करती है; chart marks background पर
   2.74–2.91:1 (3:1 fail), कोई check नहीं।
6. **Achromatic hue = 0** — CSS में powerless/`none` होना चाहिए;
   interpolation red की ओर खिंचेगा। Parser `color()` channels clamp
   करता है — wide-gamut data चुपचाप कटता है।
7. **Token layers आधी** — semantic set adapter-भिन्न (surface का मतलब
   CSS में neutral-1, DTCG/MUI में neutral-2), component layer ग़ायब,
   Tailwind `@custom-variant dark` ग़ायब (आधा dark-mode bug),
   MUI action/text/divider solid hex (official alpha ग़ायब)।
8. **दावे docs से आगे** — "semantic anchors never moved" झूठा है, code
   ±5° nudge करता है (nudge रखो, दावा बदलो); spec के numbers stale
   (208 contracts/13 adapters/118 tests, spec में पुराने)।
9. **Structure ज़रूरत से जटिल** — 6-part monorepo का फ़ायदा शून्य
   (सब एक साथ release होंगे), लागत पूरी। Monorepo backend नहीं होता;
   सवाल सिर्फ़ folders/packages का है। (Section 11)
10. **Performance** — build+validate 66–84 ms; CLI/export के लिए ठीक,
    studio slider-drag (16.7 ms frame) के लिए 4–5× धीमा।

### Top 10 fixes — priority क्रम में (proof + migration cost)

| # | Fix | Proof | Cost |
|---|---|---|---|
| 1 | `maxChroma`/cusp non-monotonic ray fix (blue) | C 0.313 in-gamut, engine 0.266; QA recompute match | Medium |
| 2 | Focus + placeholder + own-step-3 contracts | WCAG छेद, आज guarantee नहीं | छोटा |
| 3 | Dark text target-band solving | step 11 ~11:1, hierarchy ख़त्म | Medium |
| 4 | Semantic CVD lightness ladder ΔL 0.08–0.10 | warning–danger ΔEOK 0.010 measured | बड़ा (#3/#6 साथ एक round) |
| 5 | Categorical ईमानदारी: default 7, `passes=false` दिखाओ, bg 3:1 filter | default seed पर fail, चुप export | छोटा–medium |
| 6 | Ladder/bell आकार: adjacent ΔEOK ≥0.02, step 9 सबसे pure | step1→2 ΔEOK 0.013–0.020 < JND | छोटा (numbers heuristic, validate करो) |
| 7 | Powerless hue `null` + parser clamp हटाओ + CSS hex fallback | interpolation red-खिंचाव, data कटना | छोटा–medium |
| 8 | Token canonical list + adapter fixes (surface एक मतलब, Tailwind `@custom-variant`, MUI alpha/tonal) | adapter-भिन्न semantic, आधा dark bug | छोटा–medium |
| 9 | Structure: single package `lib/`+`src/` (Section 11/14) | Founder criterion; Radix/Leonardo/Material सब single-package engine | एक focused round (50 imports, 14 files) |
| 10 | Docs sync + दावे ईमानदार + Part 5 Devanagari | stale numbers, झूठा anchor दावा | छोटा, क्रम में आख़िरी |

**Structure फ़ैसला (Founder criterion: normal frontend dev तुरंत समझे):**
CEO का lean 2-part (`packages/engine` + `apps/studio`) दिशा में सही है,
पर research एक कदम और simple सुझाता है — **single package: `lib/`
(zero-dependency publishable engine, subpath exports, CLI = `bin`) +
`src/` (normal Vite React studio) + `tests/` + `docs/`**, एक ही
`package.json`, कोई workspaces नहीं। समझाना तीन line: "`src/` website
है, `lib/` library है जो npm पर जाएगी, `npm run dev` से website चलती
है।" Exact tree Section 14 में। इस round में restructure नहीं हुआ।

**Checklist (Section 1):** [x] सही/ग़लत proof सहित [x] top 10 fixes
priority + cost [x] structure verdict

---

## 2. Timeline — पुराने ज़माने से नए ज़माने तक

## 1. इतिहास — timeline table

पढ़ने का तरीका: "क्या तोड़ा" = उस कदम ने कौन-सी पुरानी धारणा/व्यवस्था तोड़ी या कौन-सी नई समस्या पैदा की। "किसने बदला" = बाद में उसकी जगह किसने ली (पूरी तरह या आंशिक)।

| साल | व्यक्ति / company | क्या बदला | कौन-सी समस्या हल हुई | क्या तोड़ा / नई समस्या | किसने बदला |
|---|---|---|---|---|---|
| 1666–1672, 1704 | Isaac Newton | Prism से white light spectrum में टूटी; *Opticks* (1704) में spectrum के दोनों सिरे जोड़कर पहला color circle, सात असमान हिस्से (https://royalsociety.org/blog/2021/11/colour-wheel/) | White = मिश्रण है, prism रंग "बनाता" नहीं; रंग light की property है | Circle musical scale की नक़ल था, perceptual बराबरी नहीं; paint (pigment) और light का फ़र्क़ बाद में confusion बना (https://royalsociety.org/blog/2021/11/colour-wheel/) | Hue circle की धारणा रही, बराबर angle और perceptual spacing बाद के systems ने दिए |
| 1802; 1850s | Thomas Young; Hermann von Helmholtz | तीन receptor types का प्रस्ताव (Young 1802), Helmholtz ने मात्रात्मक trichromatic theory बनाई (https://en.wikipedia.org/wiki/Young%E2%80%93Helmholtz_theory) | तीन number से color match क्यों संभव है, इसका शरीर-आधार | Cone sensitivities असल में मापी नहीं गई थीं; opponent अनुभव (reddish-green नहीं दिखता) इससे नहीं समझता था | Hering opponent process (1878, मौजूदा spec §1) पूरक बना; cone माप 1964 में आया (https://en.wikipedia.org/wiki/Young%E2%80%93Helmholtz_theory) |
| 1809–1810 | Johann Wolfgang von Goethe | *Zur Farbenlehre* (1810); छह रंगों का symmetrical circle, warm/cool आधे, भावना के शब्द साथ में (https://royalsociety.org/blog/2021/11/colour-wheel/) | रंग का अनुभव (afterimage, colored shadow) भी अध्ययन का विषय है | Physics में Newton के ख़िलाफ़ गया और ग़लत साबित हुआ — light/dark के मिलने से रंग बनने का दावा नहीं टिका (https://royalsociety.org/blog/2021/11/colour-wheel/) | Physics में Newton/CIE जीते; अनुभव वाला हिस्सा perceptual psychology में ज़िंदा रहा |
| 1839 | Michel Eugène Chevreul | *De la loi du contraste simultané des couleurs* — simultaneous contrast का नियम, Gobelins tapestry की dye समस्या से (https://royalsociety.org/blog/2021/11/colour-wheel/) | "Dye ख़राब है" की जगह "पड़ोसी रंग बदल देता है" — adjacency ही समस्या थी | Harmony के नियम भी उसी किताब से आए, जो बाद में law समझ लिए गए, जबकि सबूत कमज़ोर था (§3.17) | Simultaneous contrast आज भी मान्य है; harmony-geometry heuristic में उतर गई |
| 1855–1861 | James Clerk Maxwell | तीन primaries से matching का गणित (1855–57), color triangle की सोच, 1861 में तीन-filter color photograph का प्रदर्शन (https://en.wikipedia.org/wiki/Young%E2%80%93Helmholtz_theory ; https://human.libretexts.org/Courses/Coalinga_College/Color_Theory_and_Applications/01%3A_PART_1-_A_Brief_History_of_Color/1.02%3A_History_of_Colour_Theory) | रंग = तीन मात्राओं का linear मिश्रण; additive RGB की नींव | कुछ spectral रंगों के लिए negative primary चाहिए — triangle के बाहर के रंग (https://www.researchgate.net/publication/307690381_Colour_spaces_-_a_review_of_historic_and_modern_colour_models) | CIE XYZ ने imaginary primaries से negative हटाया |
| 1856–1867 | Hermann von Helmholtz | *Handbuch der physiologischen Optik* — trichromacy + आँख की optics का पूरा ढाँचा; chromaticity diagram का sketch, purple line से बंद spectrum locus (https://pmc.ncbi.nlm.nih.gov/articles/PMC11342333/) | आँख एक measuring instrument के रूप में समझ आई | फिर भी opponent अनुभव और appearance (context) बाहर रहे | CIECAM02/CAM16 जैसे appearance models ने context जोड़ा |
| 1905 | Albert H. Munsell | *A Color Notation* — Hue / Value / Chroma, perceptually बराबर steps की कोशिश, पाँच principal hues (https://human.libretexts.org/Courses/Coalinga_College/Color_Theory_and_Applications/01%3A_PART_1-_A_Brief_History_of_Color/1.02%3A_History_of_Colour_Theory) | Ramp का असली सवाल तय हुआ: बराबर दिखने वाले steps, बराबर number नहीं | Eye-measure पर आधारित था, device से जुड़ा नहीं; हर hue में chroma की सीमा अलग, solid असमान (https://pmc.ncbi.nlm.nih.gov/articles/PMC11342333/) | आज भी soil/paint/forensic में notation ज़िंदा है; screen पर OKLCH/HCT ने जगह ली |
| 1913 | CIE स्थापना | International Commission on Illumination बनी (मौजूदा spec §1; https://semmix.pl/color/models/emo11.htm) | रंग-माप का global standard body | — | आज भी वही body है |
| 1916–1917 | Wilhelm Ostwald | *Die Farbenfibel* (1916/17) — hue + white-content + black-content, double cone, 24 hues; harmony का वैज्ञानिक सिद्धांत खोजने की कोशिश (https://human.libretexts.org/Courses/Coalinga_College/Color_Theory_and_Applications/01%3A_PART_1-_A_Brief_History_of_Color/1.02%3A_History_of_Colour_Theory ; https://pmc.ncbi.nlm.nih.gov/articles/PMC11342333/) | रंग को white/black मात्रा से लिखना — HWB की सोच का पूर्वज | Perceptually uniform नहीं था; harmony-सिद्धांत सबूत पर नहीं टिका | Munsell/CIE ने माप में, HWB ने CSS notation में आंशिक जगह ली |
| 1928–1931 | W. David Wright, John Guild → CIE | Matching experiments (2° field, primaries 435.8/546.1/700 nm) → CIE 1931 RGB, फिर linear transform से XYZ + 2° standard observer; `ȳ(λ)` = luminance function (https://www.gigahertz-optik.com/en-us/service-and-support/knowledge-base/basics-light-measurement/light-color/colorimetry/) | हर रंग के तीन tristimulus number, device से आज़ाद; Y = luminance | XYZ perceptually uniform नहीं; observer सिर्फ़ 2° छोटे field का औसत है, कुछ ही observers पर आधारित (https://labcolor.net/how-colour-is-measured-from-the-eye-to-numerical-values/) | बदला नहीं गया — आज भी conversion का बीच का station है; ऊपर Lab/OKLab जैसी परतें बनीं |
| 1942 | David MacAdam | MacAdam ellipses — xy diagram पर "फ़र्क़ नहीं दिखता" वाले क्षेत्र, आकार/दिशा हर जगह अलग, green में बड़े, blue में छोटे (https://labcolor.net/how-colour-is-measured-from-the-eye-to-numerical-values/) | साबित हुआ: बराबर distance ≠ बराबर दिखने वाला फ़र्क़ | XYZ/xy पर ramp या tolerance बनाना ग़लत साबित हुआ | Uniform spaces (Lab/Luv, बाद में OKLab) की माँग यहीं से आई |
| 1960 | CIE | CIE 1960 UCS `(u,v)` diagram — MacAdam 1937 diagram को interim uniform chromaticity के लिए अपनाया; `u=4X/(X+15Y+3Z)`, `v=6Y/(X+15Y+3Z)` (https://nvlpubs.nist.gov/nistpubs/jres/74a/jresv74an1p23_a1b.pdf) | xy से ज़्यादा uniform chromaticity spacing | फिर भी exact perceptual measure नहीं; बाद में deprecated (https://site-4eeda6fe6b24.proxynsfw.com/web-archive-org/web/20090515032644/http://www.physics.nist.gov/Divisions/Div844/facilities/photo/Publications/OhnoNIP16-2000.pdf) | CIE 1976 `(u',v')` UCS ने बदला |
| 1964 | CIE | CIE 1964 supplementary standard observer, 10° field के लिए; 4° से बड़े field पर यही इस्तेमाल हो (https://www.gigahertz-optik.com/en-us/service-and-support/knowledge-base/basics-light-measurement/light-color/colorimetry/) | बड़े sample/swatch के लिए सही observer | दो observer = दो जवाब; कौन-सा इस्तेमाल हुआ, लिखना ज़रूरी हो गया | आज भी दोनों हैं; UI/screen काम आम तौर पर 2°/D65 पर चलता है |
| 1976 | CIE | CIELAB `L*a*b*` + CIELUV `L*u*v*` + `(u',v')` UCS एक साथ; Lab: `L*=116·f(Y/Yn)−16`, `a*=500·(f(X/Xn)−f(Y/Yn))`, `b*=200·(f(Y/Yn)−f(Z/Zn))` (https://printerarchive.net/guides/lab-color) | पहला बड़ा perceptual space; ΔE76 Euclidean distance | Blue/purple में hue shift (constant-hue lines मुड़ी हुई); ΔE76 saturated रंगों में फ़र्क़ बढ़ा-चढ़ाकर बताता है (https://www.researchgate.net/publication/370759494_Uniform_Color_Spaces) | ΔE के लिए CMC/CIE94/CIEDE2000; ramp के लिए OKLCH/HCT; Lab print/ICC में आज भी है |
| 1978 | Alvy Ray Smith; Joblove & Greenberg | HSV (Smith) और HSL-जैसा model (Joblove–Greenberg), SIGGRAPH 1978 — RGB cube का cylindrical re-projection (https://langsyn.org/general-colour/ ; https://chromonyms.com/history.html) | Artist के लिए slider: hue घुमाओ, saturation/lightness बदलो; सस्ता compute | Perceptual नहीं: HSL `L=50%` पर yellow और blue की lightness बहुत अलग (मौजूदा spec §3.2; https://www.hsluv.org/comparison/) | Picker में आज भी है; ramp generation में HSLuv/OKLCH ने बदला |
| 1984 | Colour Measurement Committee (SDC) | CMC(l:c) color-difference formula, `L*C*h` में weighting, आम अनुपात 2:1 और 1:1 (https://printerarchive.net/guides/lab-color) | Textile tolerance में ΔE76 से बेहतर मेल | Asymmetric है (reference/sample बदलने से जवाब बदलता है); industry-विशेष | CIE94, फिर CIEDE2000 ने सामान्य जगह ली |
| 1993–1994 | ICC (Adobe, Apple, Microsoft, SGI आदि) | International Color Consortium बना (1993), ICC profile format; PCS = XYZ/Lab (https://www.novacalculator.com/education-learning/art-and-design-fundamentals/color-space-converter/ ; https://semmix.pl/color/models/emo11.htm) | Device ↔ device रंग का अनुवाद profile से; print path का असली रास्ता | Profile नहीं तो CMYK number का कोई तय मतलब नहीं (मौजूदा spec §3.4) | आज भी वही है; iccMAX (ICC.2) HDR/wide-gamut के लिए आगे बढ़ा (https://www.w3.org/Graphics/Color/Workshop/report.html) |
| 1994–1995 | CIE | CIE94 ΔE — lightness/chroma/hue weighting `kL,kC,kH` के साथ; CIE 116-1995 में प्रकाशित (https://printerarchive.net/guides/lab-color) | ΔE76 की saturated-क्षेत्र ग़लती कुछ सुधरी | Asymmetric quasimetric; blue rotation जैसी बची ग़लती नहीं सुधरी | CIEDE2000 |
| 1996 → 1999 | HP + Microsoft → IEC | sRGB proposal (1996), IEC 61966-2-1:1999 standard; BT.709 primaries, D65, piecewise transfer curve (https://semmix.pl/color/models/emo11.htm ; http://www.w3.org/Graphics/Color/sRGB.html) | Web/screen का एक तय default gamut; hex का मतलब तय हुआ | Gamut छोटा — saturated green/red/cyan बाहर; "hex = रंग" की ग़लतफ़हमी फैली | Default आज भी यही है; Display P3 ऊपर की परत बना |
| 2000–2001 | CIE TC 1-47 | CIEDE2000 (ΔE00) — CIE Publ. 142-2001; पाँच positional corrections, blue rotation term `RT` (https://color.org/events/colorimetry/Melgosa_CIEDE2000_Workshop-July4.pdf) | Industrial tolerance का सबसे सही ΔE | Implement करना कठिन, metric नहीं (triangle inequality fail — मौजूदा spec §3.5), सिर्फ़ Lab coordinates पर चलता है | आज भी tolerance का standard (ISO/CIE 11664-6); UI ramp में ΔEOK ने जगह ली |
| 2002–2004 | CIE | CIECAM02 — CIE 159:2004; chromatic adaptation (CAT02) + surround/luminance के साथ appearance correlates: lightness, brightness, colorfulness, chroma, saturation, hue (https://auricartisan.com/tool/general/colorimetry/chromatic-adaptation-dynamic/) | रंग context में कैसा दिखेगा, इसका पूरा model | जटिल; high-chroma blue में numerical instability; Helmholtz–Kohlrausch brightness इसमें modeled नहीं (https://en.wikipedia.org/wiki/Color_appearance_model) | CAM16 (2017) ने सुधारा |
| 2012 | Alexei Boronine | HSLuv/HPLuv — CIELUV LCh का chroma हर hue/lightness पर उपलब्ध max के प्रतिशत में; HPLuv = pastel, बिना distortion वाला हिस्सा (https://www.hsluv.org/comparison/ ; https://www.boronine.com/2012/10/06/My-Progress-On-HUSL/) | HSL जैसा slider, पर lightness सच में बराबर; out-of-gamut रंग बन ही नहीं सकता | Chroma distorted है (सुविधा की क़ीमत); CIELUV की hue खामियाँ विरासत में (https://www.hsluv.org/comparison/) | OKLCH/Okhsl ने web पर ज़्यादातर जगह ले ली; HSLuv आज भी niche में है |
| 2012 | ITU-R | Rec.2020 (BT.2020) — monochromatic primaries 630/532/467 nm, D65, 10/12-bit; gamut sRGB से बहुत बड़ा (https://svgees.us/DevCon2020/index.html) | UHD TV का container gamut | कोई consumer display पूरा Rec.2020 नहीं दिखा सकता; mastering असल में P3 volume में होती है (https://svgees.us/DevCon2020/index.html) | Container आज भी यही; दिखाने की सीमा P3 है |
| ~2015–2016 | Apple | Display P3 — DCI-P3 primaries + D65 white + sRGB transfer curve; iPhone/Mac displays में फैला (https://www.w3.org/Graphics/Color/Workshop/report.html ; https://glossary.cloud/terms/color-space/) | Screen पर sRGB से ~50% ज़्यादा color volume (workshop report का आँकड़ा) (https://www.w3.org/Graphics/Color/Workshop/report.html) | दो gamut = दो सच; sRGB hex P3 रंग को काट देता है; DCI-P3 (cinema, gamma 2.6, DCI white) से नाम का confusion (मौजूदा spec §9.2) | आज का wide-gamut default; Rec.2020 container ऊपर है |
| 2016 | ITU-R | BT.2100 HDR — PQ (ST 2084, absolute 0–10,000 cd/m²) और HLG (relative), Rec.2020 primaries (https://drafts.csswg.org/css-color-hdr/ ; https://svgees.us/DevCon2020/index.html) | HDR luminance range का standard | SDR token HDR display पर tone-map होगा; web पर HDR color अभी draft है (नीचे §2) | CSS Color HDR module draft में है |
| 2017 | Li et al. | CAM16 + CAT16 + CAM16-UCS — CIECAM02 की instability ठीक, adaptation और compression एक ही response space में (https://ultrablur.github.io/en/cat/cat16/) | Appearance model भरोसेमंद हुआ; HCT और OKLab दोनों की नींव में यही data है | फिर भी भारी model; साधारण UI ramp के लिए ज़रूरत से ज़्यादा | आज का appearance reference; HCT इसी पर खड़ा है |
| ~2018–2021 | IBM Carbon | Palette steps 10–100 + semantic tokens, चार themes (white/g10/g90/g100), layering tokens; "50 grade का फ़र्क़ = accessible" जैसा नियम (मौजूदा spec §5; https://www.hipuku.dev/writing/what-the-500-in-blue-500-means) | एक token, theme बदलते ही value बदली; layer (surface पर surface) नाम से | Grade-फ़र्क़ नियम अंदाज़ा है, exact ratio नहीं | आज भी Carbon का यही ढाँचा है (https://www.carbondesignsystem.com/building-blocks/foundations/color/guidelines) |
| ~2019–2022 | Atlassian | Token grammar `color.property.role.emphasis.state`; "meaning से चुनो, look से नहीं"; chart tokens अलग, categorical 5–6 से ज़्यादा नहीं (मौजूदा spec §5; https://atlassian.design/foundations/color) | Naming grammar सबसे साफ़; emphasis/state नाम में ही है | Grammar सीखना पड़ता है; palette फिर भी hand-tuned है | आज भी यही grammar है |
| ~2020–2022 | Radix (WorkOS) | Radix Colors — 12 steps, हर step का documented काम (1–2 bg, 3–5 component, 6–8 border, 9–10 solid, 11–12 text), light/dark/alpha/P3; text contrast APCA Lc में बताया गया (https://www.hipuku.dev/writing/what-the-500-in-blue-500-means ; https://www.radix-ui.com/colors) | "Step का काम पहले, number बाद में" — role ramp का सबसे साफ़ उदाहरण | Hand-tuned scales; नया hue = नया hand-tuning; APCA guarantee legal WCAG guarantee नहीं | हमारे 12-step jobs यहीं से आए हैं (मौजूदा spec §5) |
| ~2019–2023 | Adobe Leonardo | Contrast ratio input है: background + target ratios दो, रंग solve होते हैं; interpolation space चुना जा सकता है (मौजूदा spec §5; https://github.com/adobe/leonardo/blob/main/skills/leonardo-colors/SKILL.md) | "Audit बाद में" की जगह "contrast पहले" | Roles/modes/adapters नहीं देता; key colors user को चुनने पड़ते हैं (https://colortokenskit.com/under-the-hood/other-color-systems/) | Spectrum की palette इसी से बनती है; सोच हमारे solver में है |
| 2020-12-23 | Björn Ottosson | OKLab प्रकाशित; matrices 2021-01-25 को higher precision से update; lightness/chroma CAM16 data से fit, hue IPT data से fit (https://colortable.org/methods/oklab/ ; https://en.wikipedia.org/wiki/Oklab_color_space) | Lab की blue hue-shift खामी के बिना, छोटा formula, बराबर step ≈ बराबर फ़र्क़ | Fit CAM16/IPT data पर है — CAM16 से मेल "स्वतंत्र सबूत" नहीं, बनावट ही ऐसी है (https://colortable.org/methods/oklab/); context/adaptation model नहीं है | CSS Color 4 में शामिल (2021-12 से draft में) (https://en.wikipedia.org/wiki/Oklab_color_space) |
| 2021 | Google Material 3 | HCT — Hue/Chroma CAM16 से, Tone = CIELAB `L*`; seed → tonal palettes → paired roles (primary tone 40 light / 80 dark) (https://vocab.design/hct ; https://m3.material.io/blog/science-of-color-design) | Tone का फ़र्क़ = contrast का अंदाज़ा, hue कुछ भी हो; हर fill के साथ `on-` pair | Chroma palette का है, tone का नहीं — एक tone पर hues की vividness अलग; tone-फ़र्क़ 50 भी कभी 4.5:1 से थोड़ा नीचे (https://colortokenskit.com/under-the-hood/other-color-systems/) | Android/Material का आज का system; CSS में native नहीं, library में है |
| 2022-07 | W3C CSS WG | CSS Color 4 Candidate Recommendation; `oklch()`, `lab()`, `color(display-p3 …)`, gamut mapping algorithm (https://www.w3.org/Graphics/Color/Workshop/report.html ; https://www.w3.org/TR/css-color-4/) | Web पर wide-gamut + perceptual notation, browser में ship | CR है, Recommendation नहीं — बदल सकता है, status ईमानदारी से लिखना ज़रूरी | आज भी CR draft updates जारी हैं (search listing में 2026 की draft तारीख़ें दिखती हैं — draft ही हैं) |
| 2020–2026 | W3C CSS WG | CSS Color 5 Working Draft — `color-mix()`, relative color syntax, `light-dark()`, `contrast-color()` (https://drafts.csswg.org/css-color-5/) | रंग से रंग बनाना CSS के अंदर | Draft है; कुछ features ship हो चुके, पर spec बदल सकता है | Progressive enhancement ही सुरक्षित उपयोग है |
| 2023-10-05 | W3C | WCAG 2.2 Recommendation; contrast criteria 2.1 से unchanged (https://www.w3.org/TR/WCAG22/) | Legal/audit gate तय | Ratio सिर्फ़ luminance देखता है — Helmholtz–Kohlrausch जैसी चमक नहीं पकड़ता (§3.4) | WCAG 3 draft में है, algorithm तय नहीं |
| ~2023–2026 | W3C AG WG / Myndex | APCA — signed Lc, font size/weight के साथ guidance; WCAG 3 draft से 2023 में हटाया गया, contrast algorithm "yet to be determined" (https://socrea.com/issues/issue-002 ; मौजूदा spec §6.4) | Perceptual contrast का बेहतर model होने का दावा | Standard नहीं; license web-content तक सीमित; gate बनाना ग़लत (मौजूदा spec §6.4) | Advisory ही रह सकता है |
| 2025-01-22 | Tailwind Labs | Tailwind v4 — default palette OKLCH में दोबारा लिखी, wide-gamut screens पर ज़्यादा vivid रंग के लिए (https://useuix.com/blog/tailwind-v4-oklch-palette) | OKLCH mainstream utility framework का default बना | कुछ steps sRGB से बाहर — sRGB screen पर gamut-mapped दिखेंगे (https://useuix.com/blog/tailwind-v4-oklch-palette) | आज का Tailwind default यही है |
| 2025-10-28 | DTCG (W3C Community Group) | DTCG 2025.10 — Format + Color + Resolver, Final Community Group Report; color = structured object, 14 color spaces, alias, resolver contexts (https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/) | Token file का vendor-neutral format, theming resolver के साथ | W3C Standard नहीं; tool support असमान; resolver `version` value पर spec के अंदर ही टकराव (`2025-10-01` table में, `2025-11-01` prose में) (https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/) | Flat per-mode files साथ रखना आज भी ज़रूरी है |


---

## 2. सबसे नया (2025–2026), deprecated, draft — production में क्या सुरक्षित है

### 2.1 सबसे नया

- **DTCG 2025.10 (2025-10-28)** — पहला stable token format; Format/Color/Resolver तीनों Final Community Group Reports (https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/)। Production में इस्तेमाल हो सकता है, पर tool support असमान है — resolver पढ़ने वाले tools कम हैं, इसलिए flat files साथ रखो (मौजूदा spec §8.1)।
- **Tailwind v4 OKLCH palette (2025-01)** — OKLCH का mainstream सबूत (https://useuix.com/blog/tailwind-v4-oklch-palette)। `oklch()` browser support Baseline है, Chrome 111 / Safari 15.4 / Firefox 113 से (https://useuix.com/blog/oklch-browser-support)।
- **CSS Color HDR Module** — Working Draft (search listing: 2026 की WD तारीख़ें), `rec2100-pq/hlg`, `dynamic-range-limit` (https://drafts.csswg.org/css-color-hdr/)। **Draft है, production-safe नहीं** — HDR token का कोई पक्का web contract आज नहीं है।
- **WCAG 3** — Working Draft, text contrast पर placeholder, algorithm तय नहीं; अनुमान 2030 या बाद का बताया जाता है (https://socrea.com/issues/issue-002 ; https://accessibility.build/guides/oklch-apca-color-systems)। **इस पर कोई claim नहीं।**
- इसके आगे 2025–2026 में कोई नया perceptual color space standard बना हो, इसका सबूत इस research में नहीं मिला — `UNKNOWN` (कारण: search में सिर्फ़ draft listings और tool releases आए, कोई नया CIE/W3C Recommendation नहीं)।

### 2.2 Deprecated / पुराना पड़ गया

| चीज़ | दर्जा | सबूत |
|---|---|---|
| CIE 1960 `(u,v)` UCS | Deprecated, 1976 `(u',v')` ने बदला | https://site-4eeda6fe6b24.proxynsfw.com/web-archive-org/web/20090515032644/http://www.physics.nist.gov/Divisions/Div844/facilities/photo/Publications/OhnoNIP16-2000.pdf |
| ΔE76 (ΔE\*ab) tolerance के लिए | CIEDE2000 ने बदला; सिखाने/अंदाज़े में बचा है | https://color.org/events/colorimetry/Melgosa_CIEDE2000_Workshop-July4.pdf |
| HSL/HSV ramp generation के लिए | Picker में ज़िंदा, ramp में perceptual नहीं | https://www.hsluv.org/comparison/ |
| CMC / CIE94 | CIEDE2000 के बाद niche | https://printerarchive.net/guides/lab-color |
| Wickline-type rounded CVD matrices | Provenance murky, core में कभी नहीं (मौजूदा research-notes §3.2) | https://gist.github.com/Lokno/df7c3bfdc9ad32558bb7 |
| Hex-only token format (DTCG 2022 draft shape) | 2025.10 में structured color object ने बदला | https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/ |

### 2.3 Draft — production-safe नहीं (label के साथ ही इस्तेमाल)

| चीज़ | दर्जा | सुरक्षित उपयोग |
|---|---|---|
| CSS Color 4 | Candidate Recommendation (2022-07 से), Recommendation नहीं | `oklch()`/`display-p3` ship हैं, fallback hex साथ रखो; "standard है" मत कहो (https://www.w3.org/TR/css-color-4/) |
| CSS Color 5 | Working Draft | `color-mix()`/relative syntax progressive enhancement, fallback value साथ (https://drafts.csswg.org/css-color-5/) |
| CSS Color HDR | Working Draft | कोई HDR token claim नहीं (https://drafts.csswg.org/css-color-hdr/) |
| APCA / WCAG 3 contrast | Candidate/draft, algorithm तय नहीं, license सीमित | Advisory only, gate कभी नहीं (मौजूदा spec §6.4) |
| DTCG Resolver | Final CG Report, पर tool support पतला + `version` टकराव | Resolver + flat files दोनों emit करो |

### 2.4 बड़ी companies — adopted vs rejected (सबूत के साथ)

सच यह है: कोई बड़ी company दूसरे का palette generator नहीं अपनाती; हर एक अपना system चलाती है (BLUEPRINT §1)। नीचे "adopted" का मतलब है — उस company के अपने system में वह सोच/technology है।

| Company | क्या अपनाया (सबूत) | क्या नहीं अपनाया / अलग रास्ता |
|---|---|---|
| **Apple** | Semantic dynamic colors (purpose से परिभाषित), light/dark + increased-contrast variants, Display P3 (https://docs.spookylab.ai/actions/hig-colors — secondary, Apple HIG का सार; primary HIG page इस session में सीधा verify नहीं हुआ = आंशिक UNKNOWN) | कोई numeric ramp scale नहीं; system values hardcode करना मना है — API से लो (उसी source के अनुसार) |
| **Microsoft** | Fluent 2: global ramp → alias tokens → component tokens; components सिर्फ़ alias खाते हैं (मौजूदा spec §5; https://fluent2.microsoft.design/color-tokens) | OKLCH/HCT generation का कोई public दावा नहीं मिला — `UNKNOWN` |
| **Google** | Material 3 HCT (CAM16 hue/chroma + `L*` tone), seed → tonal palettes → paired roles (https://vocab.design/hct ; https://m3.material.io/blog/science-of-color-design) | OKLCH नहीं अपनाया; HCT CSS-native नहीं, library में है |
| **GitHub** | Primer: base scales 0–13 → functional tokens → component tokens; themes light/dark/dimmed/HC/colorblind/tritanopia (मौजूदा spec §5; https://primer.style/product/getting-started/foundations/color-usage/) | Base token direct use मना; generation algorithm public standard नहीं |
| **Atlassian** | Token grammar `color.property.role.emphasis.state`, meaning-first चुनाव, chart token नियम (https://atlassian.design/foundations/color) | Palette hand-tuned है, solver-generated होने का दावा नहीं मिला — `UNKNOWN` |
| **Adobe** | Leonardo (contrast-ratio-first) से Spectrum palette; Spectrum 100–1600 scale + semantic alias (मौजूदा spec §5; https://colortokenskit.com/under-the-hood/other-color-systems/) | Leonardo roles/modes/adapters नहीं देता — tool है, पूरा system नहीं |
| **IBM** | Carbon grade steps 10–100 + semantic/layering tokens, चार themes (https://www.carbondesignsystem.com/building-blocks/foundations/color/guidelines) | Grade-फ़र्क़ नियम exact ratio की जगह अंदाज़ा है |
| **Tailwind Labs** | v4 default palette OKLCH (2025) (https://useuix.com/blog/tailwind-v4-oklch-palette) | Step-pair contrast guarantee documented नहीं (मौजूदा spec §5) |

**निष्कर्ष:** अपनाई गई साझा सोच तीन हैं — (1) primitive private, semantic/alias public; (2) guarantee pair पर, अकेले step पर नहीं; (3) dark दोबारा author, invert नहीं। Generation का गणित हर जगह अलग है (HCT, hand-tuned, Leonardo, OKLCH)। इसलिए engine की जगह "सबका replacement" नहीं, "adapter के साथ compatible + proof" है (BLUEPRINT §1 से सहमति, सबूत ऊपर है)।

---

**Checklist (Section 2):** [x] सारे नामित पड़ाव table में [x] newest/deprecated/draft [x] adopted vs rejected

---

## 3. Theory laws — formula और UI उपयोग

## 3. सिद्धांत — theory laws table

हर row: कथन, formula/मापने योग्य model, numbers, UI/ramp उपयोग, आम ग़लत उपयोग। जहाँ formula नहीं है, वहाँ साफ़ लिखा है "formula नहीं — माप का तरीका यह है"।

### 3.1 Simultaneous contrast (Chevreul 1839)

- **कथन:** एक ही रंग पड़ोसी के हिसाब से हल्का/गहरा और complementary hue की ओर झुका दिखता है; Chevreul के शब्दों में पास-पास के दो रंग "जितना हो सके उतने असमान" दिखते हैं (https://www.franklinite.org/color/perception)।
- **Model:** कोई एक formula नहीं; appearance models (CIECAM02/CAM16) surround/background parameters से इसका हिस्सा पकड़ते हैं (https://auricartisan.com/tool/general/colorimetry/chromatic-adaptation-dynamic/)।
- **Numbers:** तय number नहीं — असर background के आकार, दूरी, luminance फ़र्क़ पर निर्भर है। `UNKNOWN`: UI के लिए कोई universal correction constant मौजूद नहीं।
- **UI उपयोग:** swatch अकेला judge मत करो; token pair (fg on bg) ही सच है; preview असली surface पर दो।
- **ग़लत उपयोग:** सफ़ेद card पर palette पास करके dark surface पर वही रंग बिना जाँच ship करना।

### 3.2 Bezold–Brücke effect

- **कथन:** Constant chromaticity वाले stimulus की hue, luminance बदलने से बदलती है; ज़्यादा intensity पर रंग blue/yellow की ओर झुकते हैं, red/green कम लगते हैं (https://pmc.ncbi.nlm.nih.gov/articles/PMC4393130/ ; https://www.britannica.com/science/color/The-perception-of-colour)।
- **Model:** Luminance-on-hue effect; invariant hues (जो नहीं बदलते) लगभग unique blue/yellow के पास हैं — सटीक wavelength इस session में primary से verify नहीं = `UNKNOWN`।
- **UI उपयोग:** Dark mode में सिर्फ़ lightness घटाकर वही hue रखना "वही रंग" नहीं देता; per-hue dark remap इसी लिए जायज़ है (§4)।
- **ग़लत उपयोग:** Light ramp को invert करके dark ramp कहना।

### 3.3 Abney effect

- **कथन:** Monochromatic light में white मिलाने (purity घटाने) से hue बदलती है, जबकि "white neutral है" सोचकर hue स्थिर रहनी चाहिए थी (https://pmc.ncbi.nlm.nih.gov/articles/PMC4393130/)।
- **Model:** Purity-on-hue effect; constant-hue lines perceptual space में सीधी नहीं होतीं — यही hue torsion की जड़ है (§3.9)।
- **UI उपयोग:** Tint (white मिलाना) और shade में hue हल्का घुमाना (hue torsion) प्रकृति के ख़िलाफ़ नहीं, उसके साथ है — पर मात्रा heuristic है, law नहीं (§4)।
- **ग़लत उपयोग:** "Hue constant रखा, इसलिए रंग शुद्ध है" — constant OKLCH hue भी दिखने में हल्का घूम सकता है, और उल्टा भी।

### 3.4 Helmholtz–Kohlrausch effect

- **कथन:** Saturated रंग, उसी luminance के gray से ज़्यादा bright दिखता है; brightness:luminance ratio yellow (~575 nm) पर सबसे कम, spectrum के सिरों (blue/red) पर सबसे ज़्यादा (https://pmc.ncbi.nlm.nih.gov/articles/PMC4393130/)।
- **Model:** CIECAM02 इसे model नहीं करता (https://en.wikipedia.org/wiki/Color_appearance_model) — यानी appearance model भी अधूरा है।
- **Numbers:** कोई एक गुणक नहीं; असर saturation और hue दोनों पर है। सटीक B:L table इस session में primary से नहीं निकली = `UNKNOWN`।
- **UI उपयोग:** WCAG ratio सिर्फ़ luminance देखता है; saturated blue/red text ratio पास करके भी "चिल्लाता" लग सकता है। Solid step पर chroma cap इसी लिए है।
- **ग़लत उपयोग:** Ratio पास = comfortable, यह दावा।

### 3.5 Hunt effect

- **कथन:** Luminance बढ़ने से colorfulness बढ़ती है — वही सतह तेज़ रोशनी में ज़्यादा रंगीन, मंद में फीकी (https://pmc.ncbi.nlm.nih.gov/articles/PMC4393130/)।
- **Model:** CAM16/CIECAM02 में colorfulness `M` luminance के साथ बढ़ता है; chroma `C` white के सापेक्ष है, इसलिए अपेक्षाकृत स्थिर (https://github.com/ampas/aces-vwg-output-transforms/files/11161047/hellwig2022_PAP45.pdf)।
- **UI उपयोग:** Dark mode (कम luminance) में वही chroma फीका लगेगा — dark solid पर chroma थोड़ा बढ़ाना या lightness cusp की ओर ले जाना जायज़ है; पर gamut सीमा है (§3.10)।
- **ग़लत उपयोग:** Light/dark में एक ही chroma number को "बराबर रंगीन" कहना।

### 3.6 Stevens effect (+ Bartleson–Breneman)

- **कथन:** Luminance बढ़ने से lightness/brightness contrast बढ़ता है; surround luminance बढ़ने से image contrast बढ़ता है (Bartleson–Breneman) (https://en.wikipedia.org/wiki/Color_appearance_model ; https://pmc.ncbi.nlm.nih.gov/articles/PMC4393130/)।
- **UI उपयोग:** Bright office और अँधेरे कमरे में वही UI अलग contrast देगा; HC mode सिर्फ़ number नहीं, माहौल का भी जवाब है। Studio preview एक ही माहौल का सच है, सबका नहीं।
- **ग़लत उपयोग:** एक screenshot से "contrast ठीक है" का अंतिम फ़ैसला।

### 3.7 Chromatic adaptation — von Kries / CAT02 / CAT16

- **कथन:** आँख illuminant के हिसाब से cone gains बदल लेती है, इसलिए white paper lamp और daylight दोनों में white लगता है (color constancy की जड़, §3.14)।
- **Formula (von Kries diagonal model):**
  ```
  (R,G,B) = M · XYZ
  Rc = DR·R,  Gc = DG·G,  Bc = DB·B      जहाँ D_R = D·(R_wr/R_w) + 1 − D
  XYZc = M⁻¹ · (Rc,Gc,Bc)
  ```
  `D` = degree of adaptation (0 = बिल्कुल नहीं, 1 = पूरा); CIECAM02 में `D = F·[1 − (1/3.6)·exp(−(LA+42)/92)]`, `F` surround factor 1.0/0.9/0.8 (https://ultrablur.github.io/en/cat/basis/)।
- **CAT02 vs CAT16:** CAT02 (CIECAM02, CIE 159:2004) के cone responses कुछ wavelengths पर negative हो जाते हैं (470 nm पर R = −29.53 जैसा); CAT16 (Li et al. 2017) पूरे spectrum में positive रहता है (https://ultrablur.github.io/en/cat/cat16/)।
- **UI उपयोग:** D65 (screen) ↔ D50 (Lab/print) conversion में Bradford/CAT ही रास्ता है (मौजूदा research-notes §1.5); white point लिखे बिना Lab number अधूरा है।
- **ग़लत उपयोग:** D65 XYZ पर सीधे Lab formula लगाना; या adaptation को "white balance slider" समझकर token में घुसाना।

### 3.8 Hue constancy lines / hue torsion

- **कथन:** "वही hue" दिखने वाले रंग, lightness/chroma बदलने पर perceptual space में सीधी radial line पर नहीं रहते; Lab में blue की constant-hue line purple की ओर मुड़ती है — OKLab IPT hue data से fit करके इसे घटाता है (https://colortable.org/methods/oklab/)।
- **Model:** कोई बंद formula नहीं; माप का तरीका — constant-hue matching experiments (IPT की नींव) (https://khanlist.com/story/from-munsell-to-oklch-a-visual-history-of-colour-spaces-93d45868)।
- **UI उपयोग:** Ramp में हल्का hue torsion (tint में एक ओर, shade में दूसरी ओर) दिखने की स्थिरता बढ़ा सकता है; Ant Design का HSV hue-rotation इसी सोच का कमज़ोर रूप है (मौजूदा spec §5, secondary)।
- **ग़लत उपयोग:** Torsion की मात्रा को "science" कहना — मात्रा हर hue के लिए मापी नहीं गई है, heuristic label ज़रूरी है (§4)।

### 3.9 Cusp / gamut shape per hue

- **कथन:** हर hue पर सबसे ज़्यादा chroma एक तय lightness (cusp) पर मिलता है, और वह lightness hue के साथ बहुत बदलती है: sRGB में yellow peak chroma ~0.21, `L≈0.97` के पास; blue ~0.31, `L≈0.45` पर; magenta ~0.32, `L≈0.70` पर (https://pixel360design.com/oklch-color-converter/ ; https://sikora.software/blog/oklch-color-palettes)।
- **Formula/model:** `Cmax(L,H) = max { C : oklch(L,C,H) gamut के अंदर }` — binary search से निकाला जाता है; cusp = `argmax_L Cmax(L,H)`। कोई बंद formula नहीं, numeric खोज ही तरीका है।
- **Numbers:** ऊपर के तीन आँकड़े दो independent secondary sources से मेल खाते हैं; पूरे 360° की cusp table इस session में primary से verify नहीं = आंशिक `UNKNOWN`, पर आकार (yellow हल्का, blue गहरा) पक्का है।
- **UI उपयोग:** एक ही lightness/chroma curve सब hues पर copy करना ग़लत है; bell को cusp से normalize करना सही दिशा है (§4)। Solid step cusp के पास रखो तो vivid मिलेगा, पर text contrast वहीं सबसे कठिन होगा (yellow solid पर white text fail होगा — यह gamut का सच है, bug नहीं)।
- **ग़लत उपयोग:** "सब solid steps एक ही L पर" — yellow या तो फीका होगा या गंदा (olive/brown), blue या तो हल्का होगा या फीका।

### 3.10 Chroma vs saturation vs colorfulness

- **परिभाषाएँ (CIE):** Colorfulness = hue कितना मज़बूत दिखता है, absolute, रोशनी के साथ बढ़ता है (Hunt)। Chroma = colorfulness, उसी रोशनी के white के सापेक्ष। Saturation = colorfulness, रंग की अपनी brightness के सापेक्ष (https://docs.darktable.org/usermanual/5.6/en/special-topics/color-management/color-dimensions/ ; https://semmix.pl/color/models/emo171.htm)।
- **Formula (appearance model में):** `S ≈ C / sqrt(J)` जैसा संबंध CIECAM02/CAM16 में है — सटीक रूप इस session में primary से verify नहीं = `UNKNOWN`, दिशा पक्की है: saturation chroma और lightness दोनों पर निर्भर है।
- **Numbers:** OKLCH `C` 0 = gray, sRGB में max ~0.32, CSS में `100%` = 0.4 (https://pixel360design.com/oklch-color-converter/)। HSL saturation 100% वाला pastel भी हो सकता है — वह CIE saturation नहीं है (https://auricartisan.com/glossary/)।
- **UI उपयोग:** Ramp में chroma बोलो, saturation नहीं; "saturation 80%" जैसा token नाम HSL की ग़लती दोहराएगा।
- **ग़लत उपयोग:** OKLCH `C` को प्रतिशत saturation कहकर बेचना; HSLuv का `S` भी असल में "उपलब्ध chroma का प्रतिशत" है, CIE saturation नहीं (https://www.hsluv.org/comparison/)।

### 3.11 Lightness vs brightness vs luminance

- **परिभाषाएँ:** Luminance = physical, cd/m², `V(λ)` से weighted, XYZ का `Y`। Brightness = कितनी रोशनी आती लगती है, absolute। Lightness = brightness, उसी रोशनी के white के सापेक्ष (https://docs.darktable.org/usermanual/5.6/en/special-topics/color-management/color-dimensions/)।
- **Formula:** Relative luminance (sRGB) `L = 0.2126·Rlin + 0.7152·Glin + 0.0722·Blin`; Lab `L*` इसका cube-root-जैसा nonlinear रूप है; OKLab `L` 0–1 (मौजूदा spec §4)।
- **Numbers:** `#808080` की relative luminance ~0.216 है, आधी नहीं; OKLab `L` ~0.60 (मौजूदा research-notes §1.9)।
- **UI उपयोग:** Contrast ratio luminance पर है, ramp lightness पर — दोनों को एक समझने से solver ग़लत जगह खोजेगा। HCT tone = `L*` है, इसलिए tone-फ़र्क़ से contrast का अंदाज़ा लगता है (https://vocab.design/hct); OKLCH `L` से वह सीधा संबंध नहीं है, exact ratio मापना पड़ेगा।
- **ग़लत उपयोग:** "Lightness 0.5 = आधा contrast" कहना।

### 3.12 Warm / cool

- **कथन:** Red/yellow warm, blue/green cool — hue-heat hypothesis। Rating studies में यह संबंध मज़बूत है: एक 2024 study (n=20) में औसत rating blue −1.87, green +1.09, yellow +2.1, red +3.75 (−5…+5 scale), और intensity बढ़ने से हर रंग warm की ओर गया (https://pmc.ncbi.nlm.nih.gov/articles/PMC11538445/)।
- **पर:** असली thermal comfort (कमरा कितना गर्म लगता है) पर असर छोटा/अस्थिर है; कई studies में सिर्फ़ एक temperature condition पर असर मिला (https://www.nature.com/articles/s41598-024-71784-7)।
- **UI उपयोग:** Neutral ramp में warm/cool tint एक mood heuristic है, law नहीं; label वैसा ही लगे। "Warm neutral = cozy" का दावा rating-आधारित है, physiology का नहीं।
- **ग़लत उपयोग:** Warm/cool को hue angle के दो तय आधों में बाँटकर gate बनाना (Goethe का circle यही करता था)।

### 3.13 Color constancy

- **कथन:** Illuminant बदलने पर भी सतह का रंग अपेक्षाकृत स्थिर लगता है — white paper lamp में भी white (https://www.britannica.com/science/color/The-perception-of-colour)। Constancy आंशिक है, पूरी नहीं (https://www.franklinite.org/color/perception)।
- **UI उपयोग:** यही वजह है कि D65 screen पर बना palette कमरे की रोशनी में भी काम करता है; पर print proof और screen match में constancy पर भरोसा मत करो — वहाँ metamerism (§3.14) काटता है।
- **ग़लत उपयोग:** "आँख adjust कर लेगी" कहकर white point/ICC छोड़ देना।

### 3.14 Metamerism

- **कथन:** CIE परिभाषा — spectrally अलग stimuli, तय colorimetric system में एक ही tristimulus values (https://www.franklinite.org/color/perception)। यानी दो रंग एक रोशनी/observer पर match, दूसरी पर अलग।
- **Formula:** `∫ S1(λ)·x̄(λ)dλ = ∫ S2(λ)·x̄(λ)dλ` (तीनों CMF पर), जबकि `S1 ≠ S2` — तीन number spectrum की पूरी जानकारी नहीं रखते।
- **UI उपयोग:** Screen RGB हर रंग का metamer है — असली spectrum नहीं, आँख को वैसा लगने वाला मिश्रण। Print/brand-color match में illuminant और observer लिखना ज़रूरी है।
- **ग़लत उपयोग:** Hex match = हर जगह match, यह दावा; Pantone/brand ink का hex से "exact" वादा।

### 3.15 Afterimage (successive contrast)

- **कथन:** एक रंग को देर तक देखकर white पर नज़र डालो तो complementary hue का negative afterimage दिखता है; opponent channels की थकान/inhibition से समझाया जाता है (https://www.britannica.com/science/color/The-perception-of-colour)।
- **UI उपयोग:** बड़े saturated solid के बाद आने वाली screen पर रंग झुका लगेगा; लंबे session में palette judge करना थकी आँख से होता है — preview में neutral break/आसपास gray रखना मदद करता है। यह छोटा असर है, gate नहीं।
- **ग़लत उपयोग:** Afterimage को harmony का सबूत कहना ("आँख complementary माँगती है, इसलिए complementary palette सुंदर है") — यह छलांग सबूत से नहीं निकलती (§3.17)।

### 3.16 Irradiation

- **कथन:** काले background पर सफ़ेद square, सफ़ेद पर काले उसी आकार के square से बड़ा दिखता है; Helmholtz ने 1867 में वर्णन किया (https://www.researchgate.net/publication/16515516_Visual_Dissociations_of_Movement_Position_and_Stereo_Depth_Some_Phenomenal_Phenomena)। कम contrast पर असर उलट भी सकता है (Weale 1974, उसी source में)।
- **UI उपयोग:** Dark mode में white text/logo मोटा लगेगा — font weight एक notch कम, tracking हल्का ज़्यादा, यह जाना-पहचाना समायोजन है। Icon/border की मोटाई दोनों modes में एक रखना "बराबर" नहीं दिखेगा।
- **ग़लत उपयोग:** Light/dark में एक ही weight को pixel-perfect बराबरी कहना।

### 3.17 Harmony — science या culture?

- **सबूत:** Schloss & Palmer (2011, peer-reviewed): pair preference और harmony दोनों hue similarity बढ़ने से बढ़ते हैं; ज़्यादा contrast वाले hue pairs आम तौर पर न पसंद किए जाते हैं, न harmonious लगते हैं; figural color की पसंद उल्टी दिशा में जाती है (https://pmc.ncbi.nlm.nih.gov/articles/PMC3037488/)।
- **मतलब:** Complementary (180°) = harmonious, यह classical दावा इस प्रयोग में नहीं टिकता। Pair preference को component colors की अपनी पसंद + lightness contrast ज़्यादा समझाते हैं (उसी paper के अनुसार)।
- **टकराव:** कुछ नए काम contrast क्षेत्र (~160–220°) में preference बताते हैं — पर वह preprint/online sample है, peer-reviewed नहीं; टकराव खुद सबूत है कि एक geometric rule सब जगह नहीं चलता। इस session में वह preprint primary से verify नहीं = `UNKNOWN` के रूप में दर्ज।
- **निष्कर्ष:** Harmony modes (analogous/complementary/split/triadic/tetradic/mono) heuristic starting points हैं — culture, context, area ratio, component preference सब बदल देते हैं। Angle कभी gate नहीं बनेगा (§4)।

### 3.18 Semantic meaning — संस्कृति के हिसाब से

- **कथन:** रंग का अर्थ सीखा हुआ है, जन्मजात तय नहीं। Ecological Valence Theory: किसी रंग की पसंद उससे जुड़ी चीज़ों के औसत भाव से आती है (Schloss & Palmer की परंपरा, https://pmc.ncbi.nlm.nih.gov/articles/PMC3037488/ में संदर्भित)।
- **उदाहरण (BLUEPRINT §3.16 से, दिशा सही):** Stock market में red/green का अर्थ बाज़ार के हिसाब से उलटता है (China में red = बढ़त की परंपरा आम जानकारी है, पर इस session में primary source से verify नहीं = `UNKNOWN`, engine में hardcode मत करो)।
- **UI उपयोग:** Success=green, danger=red, warning=amber, info=blue — यह पश्चिमी software convention है, प्रकृति का नियम नहीं। Meaning pack locale/domain के हिसाब से बदलने की जगह रखो; icon/label हमेशा साथ (रंग अकेला signal कभी नहीं — WCAG 1.4.1, मौजूदा spec §6.3)।
- **ग़लत उपयोग:** Semantic hue को "universal science" कहकर बेचना।

### 3.19 Color naming boundaries

- **कथन:** Berlin & Kay (1969): भाषाओं में 2–11 basic color terms, एक तय क्रम में जुड़ते हैं (black/white → red → green/yellow → blue → brown → purple/pink/orange/gray); focal colors पर सहमति ज़्यादा, boundaries पर कम (https://blutner.de/color/color.app.evol.pdf)।
- **Numbers:** World Color Survey — 110 भाषाएँ, ~2,616 informants, Munsell chips पर naming (उसी परंपरा का सार: https://www.scribd.com/document/599266975/Berlin-and-Kay-s-Color-Theory — secondary, आँकड़े आंशिक UNKNOWN)।
- **UI उपयोग:** "Blue" और "green" की सीमा भाषा के हिसाब से हिलती है (जैसे Japanese `ao` का पुराना दायरा) — family नाम और semantic anchor का नामकरण locale में जाँचना पड़ेगा। Anchor hue का number ठीक होना और उसका नाम ठीक होना दो अलग बातें हैं।
- **ग़लत उपयोग:** English के 11 basic terms को मानव-स्वभाव का अंतिम नक्शा कहना।

### 3.20 Opponent process (पूरक, मौजूदा spec §2.2 से आगे)

- **कथन:** Reddish-green / yellowish-blue एक साथ नहीं दिखता; channels light–dark, red–green, blue–yellow (https://www.britannica.com/science/color/The-perception-of-colour)।
- **UI उपयोग:** Lab/OKLab के `a/b` axes इसी पर हैं; इन axes में interpolation से बीच का रंग कम गंदा (muddy) होता है। Unique hues (शुद्ध red/green/blue/yellow) व्यक्ति-दर-व्यक्ति हिलते हैं — सटीक hue angle का universal number नहीं है = `UNKNOWN`।
- **ग़लत उपयोग:** किसी एक hue angle को "शुद्ध green" घोषित करके anchor gate बनाना।


---

**Checklist (Section 3):** [x] 20 effects [~] formula ~7/20, numbers ~5/20 में पूरे — बाकी definition+model, QA PARTIAL दर्ज (Section 12)

---

## 4. Units encyclopedia — एक भी unit छूटा नहीं

## 2. Conversion paths (table में code से refer होंगे)

हर table के "conversion" column में नीचे के path code आएंगे, ताकि cell छोटा रहे पर formula/path पूरा मिले।

- **P1 — sRGB ⇄ OKLCH:** HEX/RGB byte ÷ 255 → gamma decode (`c ≤ 0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4`) → linear sRGB → Ottosson M1 matrix → cube-root → M2 matrix → OKLab → C = √(a²+b²), h = atan2(b,a)। उल्टा यही reverse, फिर gamut mapping (L,h पकड़कर C घटाओ, ΔEOK JND 0.02) → byte round (https://www.w3.org/TR/css-color-4/ ; https://bottosson.github.io/posts/oklab/)।
- **P2 — XYZ रास्ता:** linear RGB ⇄ XYZ-D65 3×3 matrix (primaries + D65 white से बना); XYZ-D65 ⇄ XYZ-D50 Bradford matrix; XYZ-D50 ⇄ Lab (f(t) cube-root/linear, ε = 216/24389, κ = 24389/27); Lab ⇄ LCh polar (https://www.w3.org/TR/css-color-4/)।
- **P3 — RGB-family geometry:** HSL/HSV/HSB/HWB ⇄ gamma sRGB शुद्ध algebra है (max/min/chroma), कोई XYZ नहीं; फिर P1 से OKLCH (https://www.w3.org/TR/css-color-4/ ; https://en.wikipedia.org/wiki/HSL_and_HSV)।
- **P4 — Wide RGB spaces:** encoded RGB → उस space का transfer function decode → linear → XYZ (D65, ProPhoto के लिए D50) matrix → P2/P1 से OKLCH; उल्टा reverse + gamut mapping (https://www.w3.org/TR/css-color-4/)।
- **P5 — कोई exact conversion नहीं:** physical/proprietary library (Pantone/RAL/spot आदि) — सिर्फ़ measured Lab/XYZ value मिले तो P2 से approx; number से formula नहीं बनता।
- **P6 — Video Y-family:** gamma RGB (R′G′B′) पर 3×3 matrix (BT.601/BT.709/BT.2020 coefficients अलग-अलग) → Y′ + 2 chroma; उल्टा inverse matrix → sRGB → P1 (https://en.wikipedia.org/wiki/Y'UV ; https://en.wikipedia.org/wiki/YPbPr)।

**Browser support पढ़ने का नियम:** "सभी 2026" = Chrome/Edge/Firefox/Safari के current versions। `oklch()`/`oklab()`/`lab()`/`lch()`/`color()`/`color-mix()` 2023 से सभी major browsers में हैं, relative color syntax और `light-dark()` 2024 से (https://tutorialscenter.com/css/modern-colors ; https://tidewave.net/blog/modern-css-color-functions-oklch-color-mix-and-relative-colors)।

**Design-tool support पढ़ने का नियम:** मुख्य reference Figma (Hex/RGB/HSL/HSB/CSS models, sRGB या Display P3 profile) (https://help.figma.com/hc/en-us/articles/360043042113-About-color-models ; https://help.figma.com/hc/en-us/articles/360039825114-Manage-color-profiles-in-design-files) और Adobe apps (process/spot swatches, color books) (https://helpx.adobe.com/uk/creative-cloud/adobe-color-support.html)। जहाँ tool support verify नहीं हुआ, वहाँ UNKNOWN लिखा है।

## 3. Table A — sRGB family (HEX, RGB, HSL, HSV, HWB, keywords)

| Unit | पूरा नाम | Inventor / साल | Definition | Channel ranges | Alpha | Gamut | Perceptual / device | OKLCH + sRGB conversion | Precision / rounding | Browser 2026 | Design-tool | Export use | कब use करें | कब NEVER use | Common bug |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| HEX `#RRGGBB` | Hexadecimal sRGB | HTML/CSS, 1990s; sRGB HP+Microsoft 1996, IEC 1999 (https://www.w3.org/TR/css-color-4/) | 3 byte, हर byte एक gamma-encoded channel | R,G,B 00–FF (0–255) | नहीं (6-digit) | sRGB | Device (sRGB encoding) | P1; byte÷255 से RGB | 8-bit/channel, कुल ~16.7M रंग; round-trip पर quantization | सभी, हमेशा से | Figma default model (https://help.figma.com/hc/en-us/articles/360043042113-About-color-models) | MUI colors.json, Figma, Android, fallback | Interchange, fallback, जहाँ tool माँगे | Source of truth, ramp math, P3 रंग store करना | `#808080` को "आधी रोशनी" समझना; असल linear सिर्फ़ ~0.216 है |
| HEXA `#RRGGBBAA` | Hex with alpha | CSS Color 4 (https://www.w3.org/TR/css-color-4/) | HEX + आख़िरी byte alpha; `#RGBA` short form भी | R,G,B,A 00–FF | हाँ, आख़िरी byte | sRGB | Device | P1 + alpha byte÷255 | Alpha भी 8-bit (1/255 step) | सभी 2026 | Figma `#RRGGBBAA` (https://help.figma.com/hc/en-us/articles/360043042113-About-color-models) | Alpha token जहाँ hex ही चाहिए | sRGB alpha रंग compact लिखना | Wide-gamut alpha, exact alpha (जैसे 0.5 = 128/255 ≠ 0.5) | Android `0xAARRGGBB` से order उल्टा समझना — CSS में alpha आख़िर में, Android में पहले |
| RGB `rgb()` | Red Green Blue | Additive model पुराना; CSS function CSS Color 3/4 (https://www.w3.org/TR/css-color-4/) | Gamma-encoded sRGB channels, number या % | 0–255 या 0–100%, CSS में बाहर की value भी valid, paint पर clamp/map | `/ alpha` से | sRGB | Device | P1 सीधा | Float लिख सकते हैं; byte पर round होता है | सभी | Figma RGB model | CSS, canvas, हर जगह | sRGB रंग, fallback | Perceptual ramp/interpolation (मध्य में gray/muddy) | Gamma-encoded values को average करना; linear समझकर math करना |
| RGBA `rgba()` | RGB + Alpha | CSS Color 3 legacy नाम (https://www.w3.org/TR/css-color-4/) | `rgb()` का ही पुराना नाम, अब दोनों एक जैसे | वही + alpha 0–1 या % | हाँ | sRGB | Device | P1 + alpha | वही | सभी | Figma CSS model में `rgba()` | Legacy CSS | पुराना code पढ़ना | नया code — `rgb(… / alpha)` साफ़ है | Comma syntax और space syntax mix करना — invalid हो जाता है |
| HSL `hsl()` | Hue Saturation Lightness | Joblove & Greenberg 1978 (https://en.wikipedia.org/wiki/HSL_and_HSV) | RGB cube की cylindrical geometry; L = (max+min)/2 | H 0–360°, S/L 0–100% | `/ alpha` से | sRGB (cube के अंदर ही) | Device geometry, perceptual नहीं | P3 → P1 | Float; H wrap-around | सभी | Figma HSL model | Legacy token, picker | Hue घुमाना, पुराने system से import | Ramp, contrast, "L 50% = मध्यम रोशनी" मानना — yellow और blue का L 50% बिल्कुल अलग दिखता है (https://m3.material.io/blog/science-of-color-design) | S को chroma समझना; gray पर hue अर्थहीन होते हुए भी 0 मान लेना |
| HSLA `hsla()` | HSL + Alpha | CSS Color 3 legacy (https://www.w3.org/TR/css-color-4/) | `hsl()` का पुराना नाम | वही + alpha | हाँ | sRGB | Device geometry | P3 → P1 | वही | सभी | CSS model | Legacy | पुराना code | नया authoring | RGBA वाला ही comma/space bug |
| HSV | Hue Saturation Value | Alvy Ray Smith, 1978 (https://en.wikipedia.org/wiki/HSL_and_HSV) | V = max(R,G,B); picker-friendly geometry | H 0–360°, S/V 0–100% | अलग से जोड़ना पड़ता है, CSS function नहीं | sRGB cube | Device geometry | P3 → P1 | Float | CSS में नहीं; JS/canvas में manual | Photoshop/Figma picker के पीछे यही सोच | Ant Design जैसे algorithm, picker UI | Color picker UI, image editing | Design token, ramp science — V perceptual lightness नहीं | V=100% को "सबसे हल्का" समझना; pure blue V=100% फिर भी गहरा दिखता है |
| HSB | Hue Saturation Brightness | HSV का ही दूसरा नाम (https://en.wikipedia.org/wiki/HSL_and_HSV) | B = V, बिल्कुल HSV | वही | वही | sRGB cube | Device geometry | P3 → P1 | वही | CSS में नहीं | Figma HSB model (https://help.figma.com/hc/en-us/articles/360043042113-About-color-models) | Figma से value पढ़ना | Designer की भाषा में बात करना | HSV से अलग समझकर दोनों store करना — duplicate truth | HSB के B को HSL के L से confuse करना |
| HWB `hwb()` | Hue Whiteness Blackness | Alvy Ray Smith, 1996; CSS Color 4 में आया (https://chromatone.center/theory/color/models/perceptual/) | Hue + सफ़ेद/काला मिलाने का अनुपात; W+B ≥ 100% ⇒ gray | H 0–360°, W/B 0–100% | `/ alpha` से | sRGB | Device geometry | P3 → P1 | Float; W+B > 100% पर normalize | सभी 2026 (Color 4) | UNKNOWN — Figma picker में HWB model listed नहीं (https://help.figma.com/hc/en-us/articles/360043042113-About-color-models) | CSS tint/shade | Tint/shade जल्दी बनाना | Perceptual ramp; engine parser में अभी missing है | W+B ≥ 100% पर hue ग़ायब (gray) — फिर hue वापस नहीं आता |
| 148 named colors | CSS named colors (X11 + rebeccapurple) | X11 list + `rebeccapurple` 2014 (https://css.dev/values/named-color ; https://webdesignerdepot.com/tools/css-color-names/) | हर नाम = एक fixed sRGB hex; 148 नाम, 139 अलग रंग (gray/grey जैसे alias) | कोई channel नहीं, keyword | नहीं, सब opaque | sRGB | Device (fixed table) | नाम → hex table → P1 | Exact table value, कोई rounding नहीं | सभी | ज़्यादातर tools पहचानते हैं | Prototype, test, fallback नाम | जल्दी prototype, `red`/`white`/`black` जैसे साफ़ case | Brand palette — नाम से shade नहीं बनता, रंग बदलना हो तो hex पर जाना पड़ेगा | `darkgray` असल में `gray` से हल्का है; `green` (#008000) और `lime` (#00FF00) अलग हैं |
| `transparent` | Transparent keyword | CSS Color 3/4 (https://www.w3.org/TR/css-color-4/) | `rgb(0 0 0 / 0)` — पूरी तरह पारदर्शी काला | कोई channel नहीं | Alpha = 0 fixed | sRGB (पर दिखता कुछ नहीं) | Keyword, रंग नहीं | Alpha 0; premultiplied में हर रंग से बराबर | Exact | सभी | सभी tools | Gradient fade, overlay | Fade-out, खाली background | रंगीन fade का दूसरा सिरा — काला tint घुस सकता है, उसी रंग का alpha-0 version बेहतर | Gradient `red → transparent` में बीच में गहरा/काला पड़ना (पुराने non-premultiplied व्यवहार में) |
| `currentColor` | Current color keyword | CSS Color 3/4 (https://www.w3.org/TR/css-color-4/) | Element की अपनी `color` property की value; fixed रंग नहीं, reference है | जो `color` में है वही | `color` का alpha साथ आता है | जो भी `color` का gamut | Context-dependent | पहले resolve करो, फिर P1 | Exact (reference) | सभी | SVG icon/border में आम | Icon, border, shadow जो text के साथ बदलें | Theme-aware icon/border | Token value store करना — अकेले इसका कोई रंग नहीं, engine में parse भी नहीं होता | `color: currentColor` लिखना (अपने आप को refer करना, inherited value लेता है — confusion) |


## 4. Table B — CIE / perceptual spaces

| Unit | पूरा नाम | Inventor / साल | Definition | Channel ranges | Alpha | Gamut | Perceptual / device | OKLCH + sRGB conversion | Precision / rounding | Browser 2026 | Design-tool | Export use | कब use करें | कब NEVER use | Common bug |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CIE XYZ | CIE 1931 XYZ tristimulus | CIE, 1931; Wright + Guild experiments (https://en.wikipedia.org/wiki/HSL_and_HSV) | Standard observer के 3 tristimulus; Y = luminance | X,Y,Z ≥ 0, white Y = 1 (relative) या cd/m² (absolute) | अलग से | कोई gamut limit नहीं, सारे visible रंग + imaginary भी | Colorimetric, perceptual uniform नहीं (MacAdam ellipses, 1942) | P2; XYZ-D65 → linear sRGB matrix → P1 | Float; white point ज़रूर साथ लिखो (D50/D65) | `color(xyz …)` से सभी 2026 | Color management के अंदर; picker में दुर्लभ | ICC PCS, conversion का बीच station | Conversion hub, measurement | Ramp/interpolation सीधा XYZ में — equal step ≠ equal दिखने वाला फ़र्क़ | White point न लिखना; D50 XYZ को D65 समझकर convert करना |
| xyY | CIE xyY chromaticity + luminance | CIE 1931 से derived (https://www.w3.org/TR/css-color-4/) | x = X/(X+Y+Z), y = Y/(X+Y+Z), Y luminance | x,y आम तौर पर 0–1, Y 0–1+ | अलग से | Chromaticity diagram का पूरा क्षेत्र | Colorimetric | X = xY/y, Z = (1−x−y)Y/y → P2 | y = 0 पर division फटता है (black) | CSS में सीधा नहीं | Gamut diagram, display spec (primaries xy में दिए जाते हैं) | Primaries/white point बताना | Gamut triangle, primary spec | रंग store करना — Y अलग से न हो तो रंग अधूरा | xy distance को perceptual फ़र्क़ समझना — diagram की दूरी आँख की दूरी नहीं |
| Lab `lab()` | CIE L*a*b* (CIELAB) | CIE, 1976 (https://en.wikipedia.org/wiki/HSL_and_HSV) | L* lightness, a* green–red, b* blue–yellow; CSS में D50 white | L* 0–100, a*/b* unbounded (आम तौर पर −125…125, % में 100% = 125) | `/ alpha` से | Unbounded, सारे visible रंग | Perceptual (पहला बड़ा), पर blue में hue shift | P2: Lab → XYZ-D50 → Bradford D65 → P1 | Float; L* 0.01 step काफ़ी | सभी 2026 | Adobe Lab mode, print/industrial | Print ΔE, ICC PCS, measurement | Print tolerance, ΔE00, measured color | नया UI ramp — OKLCH बेहतर hue linearity देता है (https://glossary.cloud/terms/color-space/) | D65 Lab और D50 Lab mix करना; a*/b* को −128…127 byte समझना |
| LCh(ab) `lch()` | CIE LCh (Lab का polar रूप) | CIE 1976 family (https://www.w3.org/TR/css-color-4/) | L*, C* = √(a*²+b*²), h = atan2(b*,a*) | L* 0–100, C* ≥ 0 (100% = 150), h 0–360° | `/ alpha` से | Unbounded | Perceptual, Lab वाली कमज़ोरी साथ | Polar → Lab → P2 | Float; C* = 0 पर hue powerless | सभी 2026 | कुछ tools में LCh picker | Legacy perceptual palette | Lab data को hue के साथ पढ़ना | नया authoring — blue hue shift ramp बिगाड़ता है | LCh(ab) के hue को OKLCH hue समझना — दोनों के angle अलग हैं, एक ही रंग के number अलग आएंगे |
| Luv | CIE L*u*v* (CIELUV) | CIE, 1976 (https://en.wikipedia.org/wiki/HSL_and_HSV) | L* वही, u*/v* chromaticity-based opponent axes; white point के साथ | L* 0–100, u*/v* unbounded | अलग से | Unbounded | Perceptual, Lab का साथी | XYZ → Luv formula (u′v′ chromaticity) → उल्टा XYZ → P2 | Float; white point ज़रूरी | CSS में नहीं | दुर्लभ; HSLuv के अंदर छिपा है | Lighting/display research | जहाँ chromaticity uniformity चाहिए | UI token — कोई tool/browser support नहीं | Lab और Luv के L* एक समझकर a*/u* mix करना |
| LCh(uv) | CIE LCh(uv) (Luv का polar रूप) | CIE 1976 family | L*, C*uv = √(u*²+v*²), h_uv = atan2(v*,u*) | L* 0–100, C* ≥ 0, h 0–360° | अलग से | Unbounded | Perceptual | Polar → Luv → XYZ → P2 | Float; hue powerless जब C = 0 | CSS में नहीं | HSLuv/HPLuv का आधार (https://www.hsluv.org/math/) | HSLuv के अंदर | HSLuv समझना/implement करना | सीधा authoring | LCh(ab) और LCh(uv) को एक ही "LCh" बोलना — hue angle बिल्कुल अलग |
| OKLab `oklab()` | OK Lab (Ottosson) | Björn Ottosson, Dec 2020 (https://bottosson.github.io/posts/oklab/) | L lightness, a green–red, b blue–yellow; D65; CAM16 + IPT data पर fit | L 0–1 (0–100%), a/b unbounded, आम ±0.4 (% में 100% = 0.4) | `/ alpha` से | Unbounded | Perceptual, Lab से बेहतर uniformity | Polar से OKLCH; linear sRGB matrix से सीधा P1 | Float; ΔEOK = Euclidean distance, JND 0.02 | सभी 2026 | Figma CSS model में `oklab()` स्वीकार (secondary report; primary Figma page CSS formats की list देता है https://help.figma.com/hc/en-us/articles/360043042113-About-color-models) | Interpolation, ΔE, gradient | Mixing, gradient, color difference, storage (rectangular) | Hue-based authoring अकेले — वहाँ OKLCH आसान है | a/b को Lab scale (×100) समझना; OKLab L को WCAG luminance समझना |
| OKLCH `oklch()` | OK Lightness Chroma Hue | Ottosson 2020, CSS Color 4 में 2021–22 (https://bottosson.github.io/posts/oklab/ ; https://en.wikipedia.org/wiki/Oklab) | OKLab का polar रूप: L, C = √(a²+b²), h = atan2(b,a) | L 0–1, C ≥ 0 (sRGB के अंदर आम तौर पर ≤ ~0.32, कोई fixed max नहीं), h 0–360° | `/ alpha` से | Unbounded; रंग sRGB/P3 से बाहर हो सकता है | Perceptual | P1 खुद यही है; sRGB के लिए gamut mapping ज़रूरी | L/C 4 decimal काफ़ी; h 2 decimal; C छोटा हो तो h अस्थिर | सभी 2026 | Figma CSS model; Tailwind v4 default palette OKLCH में (existing spec §5) | **हमारा authoring + CSS vars + DTCG** | Ramp, theme, token authoring | Print/ΔE00 contract — वहाँ Lab/ICC का राज है; बिना gamut check के C बढ़ाना | C = 0 पर h = 0 रखना (हमारा engine bug §1.3); हर hue पर एक जैसी max C मानना — gamut cusp hue के हिसाब से बदलता है |
| HSLuv | Human-friendly HSL (CIELUV आधार) | Alexei Boronine, ~2012–2015; UNKNOWN exact साल primary source से verify नहीं हुआ (https://www.hsluv.org/math/) | LCh(uv) में S = उस L,H पर sRGB max chroma का % | H 0–360°, S/L 0–100 | अलग से | ठीक sRGB gamut के अंदर ही रहता है | Perceptual lightness, पर S hue-dependent | HSLuv → LCh(uv) → XYZ → P2/P1 | Float; S = 100 हमेशा gamut edge | CSS में नहीं, JS library से | कुछ palette tools; Figma में native नहीं | sRGB-safe palette generation | जब हर रंग sRGB के अंदर ही चाहिए और HSL जैसा interface चाहिए | P3/wide-gamut काम — design से ही sRGB में कैद है; storage | S को chroma समझना — एक ही S अलग hue पर अलग असली chroma देता है |
| HPLuv | Human-friendly Pastel Luv | Boronine, HSLuv के साथ (https://www.hsluv.org/math/) | S = सभी hue के लिए common (minimum) max chroma का % | H 0–360°, S/L 0–100 | अलग से | sRGB के अंदर का छोटा pastel हिस्सा | Perceptual, S hue-independent | वही HSLuv रास्ता | Float | CSS में नहीं | दुर्लभ | Pastel palette | Pastel/soft palette जहाँ S का मतलब हर hue पर एक जैसा हो | Saturated रंग — HPLuv में बन ही नहीं सकते | HSLuv से confuse करना — HPLuv जानबूझकर saturated रंग छोड़ देता है |
| HCT | Hue Chroma Tone (Material) | Google Material, 2021 (Material You) (https://m3.material.io/blog/science-of-color-design) | H/C CAM16 से, Tone = CIE L* | H 0–360, C ≥ 0 (hue/tone पर max बदलता है), T 0–100 | अलग से (ARGB में alpha) | असल में sRGB में solve होता है | Perceptual + contrast-linked | HCT → CAM16 inverse → XYZ → P2; solver sRGB में chroma घटा सकता है | Float; मांगा C हमेशा मिले यह गारंटी नहीं | CSS में नहीं | Material Theme Builder, Android | Material 3 scheme generation | Material 3 dynamic color | हमारा core — OKLCH से अलग hue/chroma scale, दो truth बन जाएंगे; "Material mapping" को HCT बोलना | Tone difference की guarantee को exact WCAG ratio समझना; C मांगा = C मिला मानना |
| CAM16 | Color Appearance Model 2016 | CIE CIECAM16, Li et al. 2017 / CIE 248:2022 (https://docs.rs/colorimetry/0.0.6/x86_64-apple-darwin/colorimetry/cam/struct.CieCam16.html) | Viewing conditions के साथ appearance: J lightness, C chroma, h hue (+ Q, M, s) | J 0–100, C ≥ 0, h 0–360°; साथ में white, adapting luminance, background, surround ज़रूरी | नहीं | Unbounded (appearance) | Appearance model, सिर्फ़ space नहीं | XYZ + viewing conditions → CAM16; उल्टा XYZ → P2 | Float; conditions बदले तो number बदले | CSS में नहीं | Research tools, HCT के अंदर | Appearance prediction, HCT | जब रोशनी/surround के साथ दिखावट predict करनी हो | Token storage — conditions के बिना number अधूरा है | CAM16 hue को OKLCH/LCh hue समझना; default conditions छिपाकर number quote करना |
| CIECAM02 | CIE Color Appearance Model 2002 | CIE, 2002 (CIECAM97s का successor) (https://metricgate.com/docs/ciecam02-color-appearance/) | CAM16 का पूर्वज; CAT02 adaptation, वही J/C/h/Q/M/s correlates | J 0–100, C ≥ 0, h 0–360° + viewing conditions | नहीं | Unbounded | Appearance model | XYZ + conditions → CIECAM02 → उल्टा XYZ → P2 | Float; कुछ saturated रंगों में negative tristimulus की समस्या थी, इसीलिए CAM16 आया (https://www.colour-science-perception.com/essays/a-viewing-condition-is-an-argument/) | CSS में नहीं | Legacy research | पुराना appearance data | Legacy data पढ़ना | नया काम — CAM16 ही चुनो | CIECAM02 और CAM16 के number एक ही रंग के लिए mix करना |


## 5. Table C — Video / broadcast Y-family

साझा सच: ये सब luma (Y′, gamma-encoded RGB से बना "brightness" signal) + 2 chroma components हैं; असली luminance नहीं है। कौन-सा matrix (BT.601/709/2020) और range (full/limited) — यह बताए बिना number अधूरा है (https://en.wikipedia.org/wiki/Y'UV ; https://en.wikipedia.org/wiki/YPbPr)।

| Unit | पूरा नाम | Inventor / साल | Definition | Channel ranges | Alpha | Gamut | Perceptual / device | OKLCH + sRGB conversion | Precision / rounding | Browser 2026 | Design-tool | Export use | कब use करें | कब NEVER use | Common bug |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| YIQ (Y′IQ) | Luma + In-phase + Quadrature | NTSC, 1953 (https://semmix.pl/color/models/emo11.htm) | Y′ luma; I/Q chroma, YUV plane से 33° rotated | Y′ 0–1, I/Q लगभग ±0.6/±0.52 | नहीं | NTSC primaries का gamut | Device signal | P6 inverse matrix → R′G′B′ → P1 | Analog signal; digital में 8/10-bit | CSS में नहीं; video decode के अंदर | Video tools के अंदर | Legacy NTSC data | पुराना NTSC material पढ़ना | UI/token — कोई मतलब नहीं | Y′ को luminance या OKLab L समझना |
| YUV (Y′UV) | Luma + U + V chroma | PAL, 1960s (https://en.wikipedia.org/wiki/Y'UV) | Y′ = 0.299R′+0.587G′+0.114B′ (BT.601); U/V scaled (B′−Y′), (R′−Y′) | Y′ 0–1, U ±0.436, V ±0.615 (PAL scale) | नहीं | PAL/BT.470 primaries | Device signal | P6 | 8/10-bit; chroma subsampling (4:2:0 आदि) अलग चीज़ है | CSS में नहीं | Video pipeline | Legacy PAL, camera pipeline | Video engineering | Design token; "YUV" बोलकर असल में YCbCr देना — नाम का यह confusion सबसे आम है | YUV और YCbCr को एक समझना; full/limited range न बताना |
| YCbCr (Y′CbCr) | Luma + blue-difference + red-difference chroma (digital) | ITU-R BT.601, 1982 family (https://en.wikipedia.org/wiki/YPbPr) | YPbPr का digital रूप; JPEG/MPEG में यही चलता है | 8-bit: Y 16–235, Cb/Cr 16–240 (limited) या 0–255 (full/JPEG) | नहीं | Matrix पर निर्भर (601/709/2020) | Device signal | P6, range पहले normalize करो | 8/10/12-bit; subsampling से chroma resolution घटती है | CSS में नहीं; image/video decode में अंदर | Video/photo pipeline | JPEG, video encode | Media pipeline, compression | UI रंग store करना — subsampling/quantization से रंग बदलता है | Limited range को full समझकर decode करना — रंग washed-out या crushed; BT.601 matrix HD content पर लगाना |
| YDbDr | Luma + Db + Dr (SECAM) | SECAM, France, 1960s (https://en.wikipedia.org/wiki/Y'UV) | SECAM का रूप; ख़ास बात: linear (non-gamma) RGB पर आधारित, इसलिए Y असली luminance के करीब | Y 0–1, Db/Dr scaled chroma | नहीं | SECAM primaries | Device signal | P6 का linear variant → linear RGB → P1 | Analog | CSS में नहीं | नहीं | Legacy SECAM | सिर्फ़ ऐतिहासिक data | नया कुछ भी | बाकी Y-family जैसा gamma मानकर convert करना |
| YPbPr (Y′PbPr) | Luma + Pb + Pr (analog component) | Component video, BT.601/709 से जुड़ा (https://en.wikipedia.org/wiki/YPbPr) | Analog component signal; Pb = (B′−Y′) scaled, Pr = (R′−Y′) scaled | Y′ 0–1 (0–700mV), Pb/Pr ±0.5 | नहीं | Matrix पर निर्भर | Device signal | P6 | Analog; digital रूप YCbCr है | CSS में नहीं | Broadcast equipment | Component video | Broadcast engineering | Token/UI | YPbPr और YCbCr के number बिना scale बदले एक-दूसरे में डालना |

## 6. Table D — Print / physical systems

साझा सच: physical library का number (Pantone 485, RAL 3020) कोई formula नहीं है — वह एक physical chip/ink recipe की पहचान है। Screen पर दिखाने के लिए measured Lab/XYZ या licensed digital value चाहिए; वह भी paper/coating (C/U, K/N) के हिसाब से बदलता है। Adobe apps में ये color books licensed रूप में मिलते हैं — ANPA 300, DIC 1,280, Focoltone 763, HKS 3,520+, Toyo 1,050, Trumatch 2,000+ रंग (https://helpx.adobe.com/uk/creative-cloud/adobe-color-support.html)।

| Unit | पूरा नाम | Inventor / साल | Definition | Channel ranges | Alpha | Gamut | Perceptual / device | OKLCH + sRGB conversion | Precision / rounding | Browser 2026 | Design-tool | Export use | कब use करें | कब NEVER use | Common bug |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CMYK | Cyan Magenta Yellow Key (black) | Process printing, ~1906 से (https://www.web3.lu/tag/icc/) | 4 ink की मात्रा %; subtractive | C,M,Y,K हर एक 0–100% | नहीं (ink में alpha नहीं, tint % होता है) | Press + paper + ink पर निर्भर, sRGB से अलग आकार | Device (press) | P5: ICC profile से Lab/XYZ → P2; naive formula सिर्फ़ अंदाज़ा | % integer आम; total ink limit (जैसे 300%) press तय करता है | CSS में नहीं (device-cmyk अलग, नीचे) | Adobe CMYK mode | Print PDF, packaging | असली print, सही ICC profile के साथ | Screen token; बिना profile के CMYK number quote करना — उसका कोई fixed मतलब नहीं | RGB→CMYK naive formula को print-proof समझना; rich black vs K-only black confuse करना |
| device-cmyk() | CSS device CMYK function | CSS Color 5 draft (https://www.w3.org/TR/2026/WD-css-color-5-20261029/) | Uncalibrated CMYK CSS में लिखने का प्रस्तावित तरीका; `@color-profile` से profile जुड़ सकता है | C M Y K 0–100% या 0–1, `/ alpha` | हाँ (draft में) | Device-dependent, कोई colorimetric आधार नहीं | Device | P5; profile हो तो ICC रास्ता, वरना naive | Float | **किसी browser में नहीं** (Dec 2026) (https://markupto.com/blog/cmyk-vs-rgb-for-print) | Prince/WeasyPrint जैसे print formatter (secondary report) | भविष्य का print CSS | सिर्फ़ fallback के साथ, print formatter के लिए | Web पर अकेला — declaration drop, रंग ग़ायब | "CSS में CMYK आ गया" समझकर बिना fallback ship करना |
| Munsell | Munsell Hue Value Chroma | Albert Munsell, 1905 (https://www.pantone.com/media/downloads/munsell/L10_315_Defining_Color_Munsell_en.pdf) | Notation जैसे `5R 4/14`: hue family, value (lightness), chroma; perceptually equal steps की कोशिश | H 10 families × 10, V 0–10, C 0–~20+ | नहीं | Physical chips का gamut | Perceptual notation | P5: renotation table से xyY/Lab approx → P2 | Chip step discrete; interpolation approx | नहीं | Soil/paint/education tools | Soil science, paint, शिक्षा | Physical sample match, शिक्षा | Screen token; exact conversion का दावा | Munsell Value को L* या OKLab L समझना — तीनों अलग scale हैं |
| NCS | Natural Colour System | Swedish Colour Centre, 1964 से; Swedish standard 1979 (https://en.wikipedia.org/wiki/Natural_Color_System ; https://www.rangefabriken.se/en/colour-systems.html) | Blackness %, chromaticness %, hue (Y/R/B/G के बीच %); जैसे `S 1050-Y90R`; whiteness = 100 − blackness − chromaticness | s,c 0–100 (s+c ≤ 100), hue 4 elementary रंगों के बीच | नहीं | Physical atlas (1,950 / 2,050 रंग) (https://whtcolor.com/en/blog/what-is-ncs-color-system) | Perceptual (proprietary model) | P5: licensed measured value से Lab → P2 | Notation integer %; model continuous, atlas discrete | नहीं | Architecture/paint tools (Europe) | Architecture, paint specification | Nordic/European architecture spec | Screen token; बिना license के digital value invent करना | NCS blackness को HSL lightness या K% समझना |
| Pantone / PMS | Pantone Matching System | Pantone, 1963 (https://www.theinformedillustrator.com/2012/09/process-versus-spot-color.html) | Spot ink library number + suffix (C coated, U uncoated); base inks से recipe | Number catalog है, channel नहीं | नहीं | Ink + paper का gamut, कुछ रंग CMYK/sRGB से बाहर | Physical/proprietary | P5: licensed Lab/CMYK bridge value से approx → P2 | Chip exact, digital approx; C और U अलग दिखते हैं | नहीं | Adobe में Pantone Connect plugin से (https://helpx.adobe.com/uk/creative-cloud/adobe-color-support.html) | Brand print, packaging | Brand spot color print में | Screen token का source; number से hex "convert" करके exact बोलना; बिना license library copy करना | Pantone C का hex U पर लगाना; screen hex को print match की गारंटी समझना |
| RAL | RAL Classic / RAL Design | Germany, Classic 1927; Design 1993 (https://www.rangefabriken.se/en/colour-systems.html) | Classic: 4-digit catalog number (पहला digit hue family); Design: CIELAB-based H/L/C code जैसे `270 30 20` | Classic ~213 रंग; Design ~1,825 | नहीं | Paint/powder-coating gamut | Classic catalog, Design perceptual (Lab-based) | P5: measured Lab से P2; Design code खुद Lab-ish है पर exact Lab नहीं — UNKNOWN exact mapping primary से verify नहीं | Catalog discrete | नहीं | Industrial/architecture tools | Coating, metal, architecture | European industrial coating spec | UI token | RAL Classic number से lightness का अंदाज़ा लगाना — number क्रम lightness नहीं बताता |
| HKS | HKS spot color system | Hostmann-Steinberg + Kast+Ehinger + Schmincke, Germany (https://helpx.adobe.com/uk/creative-cloud/adobe-color-support.html) | 120 spot रंग, coated (K) / uncoated (N) books, हज़ारों tones | Catalog number + K/N suffix | नहीं | Ink + paper | Physical/proprietary | P5 | Chip exact, digital approx | नहीं | Adobe color book | German/European print | वहाँ की print spec जहाँ HKS चलता है | Screen token | HKS K और N को एक रंग समझना |
| DIC | DIC Color System Guide | DIC, Japan (https://helpx.adobe.com/uk/creative-cloud/adobe-color-support.html) | Japanese spot ink guide, Munsell-आधारित व्यवस्था; Adobe book में 1,280 रंग | Catalog number | नहीं | Ink + paper | Physical/proprietary | P5 | Chip exact | नहीं | Adobe color book | Japanese print | Japan print spec | Screen token | DIC number को Pantone number से table बिना match करना |
| Toyo | Toyo Color Finder | Toyo Ink, Japan (https://helpx.adobe.com/uk/creative-cloud/adobe-color-support.html) | 1,050 ink रंग, Munsell model पर व्यवस्थित | Catalog number | नहीं | Ink + paper | Physical/proprietary | P5 | Chip exact | नहीं | Adobe color book | Japan/US print | वहाँ की spec जहाँ Toyo चलता है | Screen token | Toyo/DIC/Pantone को आपस में exact equivalent मानना |
| ANPA | American Newspaper Publishers Association palette | ANPA, USA (https://helpx.adobe.com/uk/creative-cloud/adobe-color-support.html) | अख़बार print के लिए 300 spot रंग | Catalog number | नहीं | Newsprint ink gamut (छोटा) | Physical | P5 | Chip exact | नहीं | Adobe color book | Newspaper print | Newspaper spot spec | Screen/brand token — newsprint gamut बहुत छोटा है | ANPA रंग को coated paper पर वैसा ही दिखने की उम्मीद |
| Focoltone | Four Colour Tones | Wales, patented 1984 (https://www.theinformedillustrator.com/2012/09/process-versus-spot-color.html) | 763 रंग जो सिर्फ़ CMYK process inks के overprint से बनते हैं | Catalog, हर रंग के पीछे CMYK % | नहीं | CMYK process gamut के अंदर ही | Process-print catalog | CMYK % → P5 (ICC) या naive approx | CMYK % integer | नहीं | Adobe color book | Process print matching | जब spot ink नहीं, सिर्फ़ CMYK चलेगा | Screen token | Focoltone को spot ink समझना — यह process है, इसीलिए trapping आसान है |
| Trumatch | Trumatch Color Finder | 1990 (https://www.theinformedillustrator.com/2012/09/process-versus-spot-color.html) | 2,000+ CMYK-achievable रंग, hue/saturation/brightness व्यवस्था, Munsell-आधारित | Catalog, पीछे CMYK % | नहीं | CMYK process gamut | Process-print catalog | CMYK % → P5 | CMYK % | नहीं | Adobe color book | Process print matching | CMYK print में predictable रंग चुनना | Screen token | Trumatch HSB को screen HSB समझना |
| Spot color | Spot (special) ink color | Print industry, पुराना अभ्यास | अलग plate से छपने वाली एक तैयार ink; process CMYK से नहीं बनती | एक ink, tint % 0–100 | Tint ही alpha जैसा काम करता है | Ink का अपना gamut, metallic/fluorescent भी संभव | Physical | P5: measured Lab से screen approx | Tint % | नहीं (CSS में कोई spot नहीं) | Adobe spot swatch — document mode से स्वतंत्र रहता है (https://helpx.adobe.com/uk/creative-cloud/adobe-color-support.html) | Brand, packaging, metallic | Brand exactness, metallic, एक-दो रंग की छपाई | Screen पर exact दिखाने का दावा; हर रंग spot बनाना — plate cost बढ़ता है | Spot को CMYK में convert करके वही रंग मानना; screen preview को proof मानना |
| ICC-profile color | ICC profile से परिभाषित रंग | International Color Consortium, 1993; ICC.1 v4.4 2022 (https://en.wikipedia.org/wiki/ICC_Profile) | Device values + profile = अर्थ; profile device ⇄ PCS (XYZ या Lab, D50) mapping देता है | Profile के data space पर निर्भर (RGB/CMYK/Lab…) | Profile के बाहर, अलग channel | Device का असली gamut | Device + colorimetric PCS | Device → PCS (XYZ/Lab D50) → Bradford → P2/P1 | Profile LUT/matrix precision; rendering intent (perceptual/relative/saturation/absolute) result बदलता है | Browser image profile पढ़ते हैं; CSS `@color-profile` अभी नहीं चलता (https://markupto.com/blog/cmyk-vs-rgb-for-print) | Adobe/Figma (sRGB/P3 profile) | Print, photo, wide-gamut image | असली print/photo workflow | बिना profile के device number quote करना; intent न बताना | Profile assign vs convert confuse करना — Figma में Assign values रखता है रूप बदलता है, Convert रूप रखता है values बदलता है (https://help.figma.com/hc/en-us/articles/360039825114-Manage-color-profiles-in-design-files) |


## 7. Table E — `color()` spaces और बाकी CSS color functions

याद रखो: पहली 9 rows असली `color()` predefined spaces हैं; आख़िरी 6 (`lab`, `lch`, `oklab`, `oklch`, `hsl`, `hwb`) अलग functions हैं, `color()` के अंदर नहीं लिखे जाते (https://www.w3.org/TR/css-color-4/ ; https://zipkit.dev/cheatsheets/color-formats/)। Gamut volume (million Lab units, CSS Color 4): sRGB 0.820, display-p3 1.233, a98-rgb 1.310, rec2020 2.042, prophoto-rgb 2.896 (https://www.w3.org/TR/css-color-4/)।

| Unit | पूरा नाम | Inventor / साल | Definition | Channel ranges | Alpha | Gamut | Perceptual / device | OKLCH + sRGB conversion | Precision / rounding | Browser 2026 | Design-tool | Export use | कब use करें | कब NEVER use | Common bug |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `color(srgb …)` | sRGB via color() | IEC 61966-2-1, 1999 (proposal 1996) | वही sRGB, channels 0–1 float में | R,G,B 0–1 (बाहर भी valid) | `/ alpha` | sRGB (0.820) | Device | P1, byte की जगह float | Float precision, HEX से ज़्यादा | सभी 2026 | Figma CSS model `color(srgb …)` | Float sRGB चाहिए तब | जब byte rounding नहीं चाहिए | HEX से अलग रंग समझना — वही sRGB है | `color(srgb 255 0 0)` लिखना — यहाँ scale 0–1 है, 255 नहीं |
| `color(srgb-linear …)` | Linear-light sRGB | CSS Color 4 predefined | Gamma हटाया हुआ sRGB; light की असली मात्रा, additive | R,G,B 0–1 (बाहर = out of gamut) | `/ alpha` | sRGB primaries, linear | Device primaries, physical light | सीधा Ottosson matrix → OKLab; gamma encode से sRGB | Float; छोटी values में precision ज़रूरी | सभी 2026 | Shader/compositing tools | HDR pipeline, compositing, shader | Light math, mixing, blur | सीधा authoring — आँख को nonlinear लगता है, मध्य gray बहुत गहरा | Linear value को screen पर सीधा दिखाकर "रंग बदल गया" कहना |
| `color(display-p3 …)` | Display P3 | Apple, ~2015; DCI-P3 primaries + D65 + sRGB curve (https://auricartisan.com/library/learn/articles/2026-05-25-rgb-working-spaces-compared) | P3 primaries R(0.680,0.320) G(0.265,0.690) B(0.150,0.060), D65 | R,G,B 0–1 | `/ alpha` | sRGB से ~50% बड़ा volume (1.233) | Device (आधुनिक screen) | P4 via XYZ-D65 | Float | सभी 2026; screen P3 न हो तो gamut-map | Figma P3 profile (https://help.figma.com/hc/en-us/articles/360039825114-Manage-color-profiles-in-design-files) | Wide-gamut web, Apple platforms | Brand रंग जो sRGB से बाहर है, fallback के साथ | बिना sRGB fallback के — पुरानी screen पर रंग बदलेगा, badge/label ज़रूरी | DCI-P3 (cinema, DCI white, gamma 2.6) और Display P3 को एक समझना |
| `color(a98-rgb …)` | Adobe RGB (1998) | Adobe, 1998 (https://auricartisan.com/library/learn/articles/2026-05-25-rgb-working-spaces-compared) | sRGB वाले R/B primaries, हरा primary ज़्यादा saturated G(0.21,0.71), D65, gamma ~2.2 (563/256) | R,G,B 0–1 | `/ alpha` | 1.310, ख़ासकर green/cyan में बड़ा | Device/working space | P4, transfer pure power ~2.2 | Float; 8-bit में banding का risk | सभी 2026 (parse/map) | Photoshop working space | Photo/print workflow | Photo editing, print की तैयारी | UI token — कोई screen natively a98 नहीं दिखाती | a98 file को sRGB समझकर खोलना — रंग फीका दिखेगा |
| `color(prophoto-rgb …)` | ProPhoto RGB (ROMM RGB) | Kodak, 1998; ISO 22028-2 (https://frameandfocal.com/photography-glossary/what-is-prophoto-rgb) | Imaginary primaries (visible locus के बाहर), D50, gamma 1.8 | R,G,B 0–1, बहुत-सी values imaginary रंग | `/ alpha` | 2.896, सबसे बड़ा; कई रंग दिख ही नहीं सकते | Working/archival space | P4 via XYZ-D50 | 16-bit ज़रूरी, 8-bit में भारी banding | सभी 2026 (parse/map) | Lightroom/Photoshop archival | Photo archival, editing intermediate | Photo pipeline का intermediate | UI/export final — ज़्यादातर रंग screen पर आएंगे ही नहीं | ProPhoto को "सबसे अच्छा" समझकर web पर भेजना |
| `color(rec2020 …)` | ITU-R BT.2020 | ITU, 2012 (https://auricartisan.com/library/learn/articles/2026-05-25-rgb-working-spaces-compared) | UHD primaries R(0.708,0.292) G(0.170,0.797) B(0.131,0.046), D65; CSS में transfer BT.1886-जैसा | R,G,B 0–1 | `/ alpha` | 2.042; आज की screen पूरा नहीं दिखा सकती | Device (broadcast/UHD) | P4 via XYZ-D65 | 10/12-bit असली pipeline में | सभी 2026 (parse/map) | Video tools | UHD/HDR video, भविष्य का wide gamut | Video, HDR की तैयारी | आज का UI token — screen gamut-map कर देगी, फ़ायदा नहीं | Rec2020 container में sRGB रंग रखकर "wide gamut हो गया" समझना |
| `color(xyz …)` | CIE XYZ (D65 अर्थ) | CSS Color 4: `xyz` = `xyz-d65` (https://zipkit.dev/cheatsheets/color-formats/) | XYZ tristimulus, D65 white | X,Y,Z आम 0–1+, बाहर भी valid | `/ alpha` | Unbounded | Colorimetric | P2 सीधा | Float | सभी 2026 | Color management | Measurement interchange | जब XYZ data ही मिला हो | Authoring — इंसान के लिए अर्थहीन | `xyz` को D50 समझना — CSS में यह D65 है |
| `color(xyz-d50 …)` | CIE XYZ, D50 white | CSS Color 4 / ICC PCS | XYZ, D50 white (0.3457, 0.3585) | X,Y,Z 0–1+ | `/ alpha` | Unbounded | Colorimetric | Bradford → XYZ-D65 → P2/P1 | Float | सभी 2026 | ICC/print pipeline | Print/ICC interchange | Lab/ICC data के साथ | Screen authoring | D50 XYZ को बिना Bradford के sRGB matrix में डालना |
| `color(xyz-d65 …)` | CIE XYZ, D65 white | CSS Color 4 | XYZ, D65 white (0.3127, 0.3290) | X,Y,Z 0–1+ | `/ alpha` | Unbounded | Colorimetric | Linear sRGB matrix → P1 | Float | सभी 2026 | Color management | Conversion hub | Pipeline के बीच में | Authoring | White Y = 1 की जगह 100 scale (कुछ tools Y=100 देते हैं) mix करना |
| `lab()` (color() नहीं) | CIE Lab function | CSS Color 4 | Table B वाली Lab, D50 | L 0–100%, a/b ±125 scale | `/ alpha` | Unbounded | Perceptual | P2 | Float | सभी 2026 | Adobe Lab | Print/measured | Table B देखो | `color(lab …)` लिखना — invalid है | यही सबसे आम syntax bug है इस group में |
| `lch()` (color() नहीं) | CIE LCh function | CSS Color 4 | Table B वाली LCh(ab), D50 | L 0–100%, C ≥ 0, h° | `/ alpha` | Unbounded | Perceptual | P2 | Float | सभी 2026 | कुछ tools | Legacy perceptual | Table B देखो | `color(lch …)` लिखना | LCh hue = OKLCH hue मानना |
| `oklab()` (color() नहीं) | OKLab function | CSS Color 4 | Table B वाली OKLab, D65 | L 0–1/%, a/b ±0.4 scale | `/ alpha` | Unbounded | Perceptual | P1 | Float | सभी 2026 | Figma CSS model | Mixing/gradient | Table B देखो | `color(oklab …)` लिखना | a/b % scale भूलना (100% = 0.4) |
| `oklch()` (color() नहीं) | OKLCH function | CSS Color 4 | Table B वाली OKLCH, D65 | L 0–1/%, C ≥ 0, h° | `/ alpha` | Unbounded | Perceptual | P1 | Float | सभी 2026 | Figma CSS, Tailwind v4 | हमारा मुख्य export | Table B देखो | `color(oklch …)` लिखना | L % और number mix करके 0.62 की जगह 62 लिखना |
| `hsl()` (color() नहीं) | HSL function | CSS Color 3/4 | Table A वाली HSL, sRGB | H°, S/L % | `/ alpha` | sRGB | Device geometry | P3 → P1 | Float | सभी | Figma HSL | Legacy | Table A देखो | `color(hsl …)` लिखना; ramp | S/L में % भूलना — invalid |
| `hwb()` (color() नहीं) | HWB function | CSS Color 4 | Table A वाली HWB, sRGB | H°, W/B % | `/ alpha` | sRGB | Device geometry | P3 → P1 | Float | सभी 2026 | UNKNOWN Figma में | Tint/shade | Table A देखो | `color(hwb …)` लिखना | W/B में % भूलना |


## 8. Table F — `color-mix()` के सारे interpolation spaces + hue methods

साझा सच: `color-mix(in <space>, रंग1 %, रंग2 %)` दोनों रंगों को उस space में बदलकर, premultiplied alpha में, सीधी रेखा में interpolate करता है। Space न लिखो तो default **oklab** है (CSS Color 5, Oct 2026 draft) (https://www.w3.org/TR/2026/WD-css-color-5-20261029/)। Percentages का योग 100% से कम हो तो alpha उतना घट जाता है; ज़्यादा हो तो normalize होता है (https://www.w3.org/TR/2026/WD-css-color-5-20261029/ ; https://learn.sachinmaurya.com/html-and-css/typography-colour-motion/color-mix-and-relative-colour)। Rectangular spaces: srgb, srgb-linear, display-p3, a98-rgb, prophoto-rgb, rec2020, lab, oklab, xyz, xyz-d50, xyz-d65। Polar spaces: hsl, hwb, lch, oklch — सिर्फ़ इन्हीं में hue method लगता है (https://www.w3.org/TR/2026/WD-css-color-5-20261029/)। `color-mix()` 2023 से सभी major browsers में है (https://tutorialscenter.com/css/modern-colors)।

| Unit | पूरा नाम | Inventor / साल | Definition | Channel ranges | Alpha | Gamut | Perceptual / device | OKLCH + sRGB conversion | Precision / rounding | Browser 2026 | Design-tool | Export use | कब use करें | कब NEVER use | Common bug |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `color-mix(in srgb, …)` | sRGB में mix | CSS Color 5 | Gamma-encoded channels की सीधी average | Input रंग कोई भी, mix sRGB cube में | Premultiplied; % योग < 100 तो alpha घटा | sRGB में कैद, बाहर का रंग पहले map होगा | Device | Result sRGB → P1 | Float, paint पर byte | सभी 2026 | CSS ही | Legacy-जैसा blend | जब पुराना muddy blend ही चाहिए (जानबूझकर) | Quality tint/shade — बीच में gray/muddy पड़ता है | Blue + yellow = gray देखकर हैरान होना; यह srgb mix का स्वभाव है |
| `color-mix(in srgb-linear, …)` | Linear sRGB में mix | CSS Color 5 | असली light की मात्रा में average — physically सही mixing | Linear channels | Premultiplied | sRGB primaries | Physical light | Result linear → P1 | Float | सभी 2026 | Shader/compositing | Light mixing, glow, blur | Physical light blend | UI tint — बीच का रंग उम्मीद से हल्का लगेगा | Encoded वाला result expect करना |
| `color-mix(in display-p3, …)` | Display P3 में mix | CSS Color 5 | P3 encoded channels में average | P3 channels 0–1 | Premultiplied | P3 | Device | Result P3 → P4 | Float | सभी 2026 | CSS | P3 brand रंगों का blend | दोनों रंग P3 हों और result P3 में ही रखना हो | sRGB-only audience — result map होगा | P3 mix को sRGB screen पर वैसा ही दिखने की उम्मीद |
| `color-mix(in a98-rgb, …)` | Adobe RGB में mix | CSS Color 5 | a98 encoded channels में average | a98 channels | Premultiplied | a98 | Device/working | Result → P4 | Float | सभी 2026 | Photo pipeline | Photo blend | Photo workflow | UI | UI में कोई फ़ायदा नहीं, सिर्फ़ confusion |
| `color-mix(in prophoto-rgb, …)` | ProPhoto में mix | CSS Color 5 | ProPhoto encoded channels में average | ProPhoto channels | Premultiplied | ProPhoto (imaginary समेत) | Working space | Result → P4 | Float | सभी 2026 | Photo archival | Archival blend | Photo intermediate | UI/final export | Imaginary रंगों का mix screen पर map होकर बदलना |
| `color-mix(in rec2020, …)` | Rec2020 में mix | CSS Color 5 | Rec2020 encoded channels में average | Rec2020 channels | Premultiplied | Rec2020 | Device/broadcast | Result → P4 | Float | सभी 2026 | Video | UHD blend | Video pipeline | आज का UI | Screen gamut से बाहर का result |
| `color-mix(in lab, …)` | CIE Lab में mix | CSS Color 5 | Lab (D50) rectangular interpolation | L* 0–100, a*/b* | Premultiplied | Unbounded, result बाहर हो सकता है | Perceptual (पुराना) | Result Lab → P2 | Float | सभी 2026 | Legacy perceptual tools | Legacy palette blend | जब Lab data से ही काम हो | नया UI — oklab बेहतर है, blue hue shift | Lab mix में blue-purple का hue भटकना |
| `color-mix(in oklab, …)` | OKLab में mix (**default**) | CSS Color 5 | OKLab rectangular interpolation; space न लिखो तो यही | L 0–1, a/b ±0.4 आम | Premultiplied | Unbounded | Perceptual | Result OKLab → polar = OKLCH | Float | सभी 2026 | CSS, palette tools | **Tint/shade/overlay का default चुनाव** | लगभग हर UI blend | जब hue रास्ता control करना हो — वहाँ oklch + hue method | Default oklab है यह भूलकर srgb वाला result expect करना |
| `color-mix(in xyz, …)` | XYZ-D65 में mix | CSS Color 5 | XYZ additive interpolation = light जोड़ना | X,Y,Z | Premultiplied | Unbounded | Colorimetric/physical | Result XYZ → P2 | Float | सभी 2026 | Light simulation | Light mixing | Physical light जोड़ना | UI tint — perceptual नहीं | XYZ mix को perceptual समझना |
| `color-mix(in xyz-d50, …)` | XYZ-D50 में mix | CSS Color 5 | D50 XYZ में interpolation | X,Y,Z D50 | Premultiplied | Unbounded | Colorimetric | Bradford → P2 | Float | सभी 2026 | Print pipeline | Print-side blend | ICC/Lab workflow के साथ | UI | D50/D65 mix-up |
| `color-mix(in xyz-d65, …)` | XYZ-D65 में mix | CSS Color 5 | `in xyz` जैसा ही, explicit नाम | X,Y,Z D65 | Premultiplied | Unbounded | Colorimetric | P2 | Float | सभी 2026 | Light simulation | Light mixing | Explicit लिखना हो तब | UI tint | `xyz` और `xyz-d65` को अलग समझना — एक ही है |
| `color-mix(in hsl, …)` | HSL में mix (polar) | CSS Color 5 | Hue angle के साथ HSL interpolation | H°, S/L % | Premultiplied | sRGB | Device geometry | Result HSL → P3 → P1 | Float; hue method लगता है | सभी 2026 | Legacy | Rainbow-ish blend | जानबूझकर hue घुमाना हो | Quality palette — L perceptual नहीं, बीच में अजीब चमक | Gray के साथ mix में hue अचानक कूदना (powerless hue) |
| `color-mix(in hwb, …)` | HWB में mix (polar) | CSS Color 5 | Hue + whiteness/blackness interpolation | H°, W/B % | Premultiplied | sRGB | Device geometry | Result HWB → P3 → P1 | Float; hue method लगता है | सभी 2026 | दुर्लभ | Tint blend | HWB authoring के साथ | Perceptual काम | W+B ≥ 100% वाले gray का hue ग़ायब होना |
| `color-mix(in lch, …)` | CIE LCh में mix (polar) | CSS Color 5 | LCh(ab) में hue के साथ interpolation; chroma बना रहता है | L* , C*, h° | Premultiplied | Unbounded | Perceptual (पुराना) | Result LCh → P2 | Float; hue method लगता है | सभी 2026 | Legacy perceptual | Vivid gradient (legacy) | Lab-based system में vivid blend | नया काम — oklch बेहतर | Blue region में hue shift से gradient का रंग बदलना |
| `color-mix(in oklch, …)` | OKLCH में mix (polar) | CSS Color 5 | OKLCH में interpolation; chroma बना रहता है, hue रास्ता control होता है | L, C, h° | Premultiplied | Unbounded, result gamut से बाहर हो सकता है | Perceptual | Result खुद OKLCH; sRGB के लिए gamut map | Float; hue method लगता है | सभी 2026 | CSS, palette tools | Vivid gradient, tint | जब बीच में रंग फीका न पड़े | जब result का gamut में रहना ज़रूरी हो और check न किया हो — बीच का रंग बाहर जा सकता है | दो in-gamut रंगों का oklch mix बीच में out-of-gamut होना |
| `shorter hue` | छोटा hue रास्ता (default) | CSS Color 4 interpolation (https://www.w3.org/TR/css-color-4/) | Hue circle पर छोटी तरफ़ से जाना (≤ 180°) | Polar spaces में ही | — | — | Geometry नियम | Hue angle adjust करके interpolation | Exact नियम | सभी 2026 | CSS gradient/mix | Default व्यवहार | लगभग हमेशा | जब लंबा rainbow रास्ता चाहिए | Default यही है यह न जानना; 350° से 10° का mix 180° से गुज़रने की उम्मीद करना — असल में 0° से जाएगा |
| `longer hue` | लंबा hue रास्ता | CSS Color 4 | Hue circle पर लंबी तरफ़ से जाना (≥ 180°) | Polar में ही | — | — | Geometry नियम | वही | Exact | सभी 2026 | CSS | Rainbow gradient | जानबूझकर सारे hue घुमाना | सामान्य tint — बीच में अनचाहे रंग आएंगे | Longer को "ज़्यादा smooth" समझना |
| `increasing hue` | बढ़ता hue | CSS Color 4 | Hue सिर्फ़ बढ़ती दिशा में (0→360 की ओर) | Polar में ही | — | — | Geometry नियम | वही | Exact | सभी 2026 | CSS | Directional gradient | जब hue का बढ़ना ही design हो | सामान्य blend | Increasing और shorter को एक समझना — 350°→10° increasing में 20° चलेगा, 10°→350° में 340° |
| `decreasing hue` | घटता hue | CSS Color 4 | Hue सिर्फ़ घटती दिशा में | Polar में ही | — | — | Geometry नियम | वही | Exact | सभी 2026 | CSS | Directional gradient | उल्टी दिशा का design | सामान्य blend | Increasing वाला ही confusion उल्टा |


## 9. Table G — CSS functions और compositing + HDR

| Unit | पूरा नाम | Inventor / साल | Definition | Channel ranges | Alpha | Gamut | Perceptual / device | OKLCH + sRGB conversion | Precision / rounding | Browser 2026 | Design-tool | Export use | कब use करें | कब NEVER use | Common bug |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Relative color syntax `oklch(from …)` | Relative color syntax | CSS Color 5 (https://www.w3.org/TR/2026/WD-css-color-5-20261029/) | Origin रंग को target space में बदलकर उसके channel keywords (`l c h alpha` आदि) से नया रंग बनाना; `calc()` चलता है | Target function के channels; keyword plain number हैं (rgb में r 0–255, oklch में l 0–1) | `alpha` keyword + `/ value` | Target space का | Target space पर निर्भर | Origin → target space conversion (P1/P2/P3) फिर channel edit | Float; channel clamp नहीं होता, gamut mapping paint पर | सभी 2026, 2024 से (Safari 18 आख़िरी) (https://tutorialscenter.com/css/modern-colors) | CSS ही; token tools में UNKNOWN | Hover/pressed/border derive करना | एक seed से state variants derive करना, runtime theme | Token का source of truth — derived value हर browser में compute होगा, audit/validator को वही math दोहराना पड़ेगा; fallback के बिना पुराना browser | `calc(l - 10%)` लिखना — keyword number है, % नहीं; legacy comma syntax में `from` invalid है |
| `light-dark()` | Light-dark function | CSS Color 5 (https://www.w3.org/TR/2026/WD-css-color-5-20261029/) | `light-dark(lightValue, darkValue)` — element के used color-scheme से एक चुनता है | दोनों तरफ़ कोई भी `<color>` | दोनों values का अपना alpha | Values पर निर्भर | Context-dependent | चुनी हुई value ही रंग है, फिर P1 | Exact चुनाव | सभी 2026, 2024 से (https://tutorialscenter.com/css/modern-colors) | CSS ही | Semantic token एक line में | Light/dark semantic token, `color-scheme: light dark` के साथ | जब theme class/attribute से चलता हो और color-scheme न set हो — हमेशा light value आएगी; token storage में | `color-scheme` घोषित करना भूलना — function चुपचाप light देता रहता है |
| `contrast-color()` | Contrast color function | CSS Color 5 draft में; कुछ sources Color 6 draft कहते हैं — contradiction §12 में (https://www.w3.org/TR/2026/WD-css-color-5-20261029/ ; https://www.thedds.com.au/insights/contrast-color-baseline-design-tokens) | दिए रंग के against black या white, जो ज़्यादा contrast दे; tie पर white | Input कोई भी `<color>`, output सिर्फ़ black/white | Output opaque | sRGB black/white | WCAG 2.x luminance आधारित (UA algorithm चुन सकता है) | Input → luminance → black/white चुनाव | दो ही output; mid-tone पर दोनों 4.5:1 से नीचे हो सकते हैं | **Baseline Newly Available 10 Apr 2026**: Safari 26, Firefox 146, Chrome/Edge 147 (https://talkingtech.io/contrast-color-ships-everywhere-heres-where-it-quietly-fails/ ; https://www.hongkiat.com/blog/css-contrast-color-text/) | CSS ही | Badge/button text auto | User-chosen background पर text, fallback के साथ | Design system का on-color नियम — वहाँ हमारा validator exact pair check करता है; "contrast guaranteed" बोलना — mid-tone पर guarantee नहीं | बिना static fallback ship करना — पुराना browser declaration drop कर देगा; Samsung Internet अभी unsupported बताया गया है (secondary report) |
| Porter-Duff compositing | Porter-Duff alpha compositing operators | Thomas Porter + Tom Duff, 1984 (https://mediacoding.dev/library/porter-duff-compositing-operators-explained) | Premultiplied रंगों पर 12 operators; source-over default: result = src + dst×(1−srcAlpha) | हर channel premultiplied 0–1 | Alpha खुद एक channel, वही formula | जिस space में composite करो उसी का | Algebra, space-neutral | पहले composite (चुने space में), फिर P1; alpha token का contrast composited रंग पर ही measure होगा | Float; 8-bit premultiplied में precision loss | सभी, canvas/CSS का आधार | हर graphics tool | Alpha token, overlay, scrim, shadow | Alpha रंग को background पर रखकर असली दिखने वाला रंग निकालना | Alpha रंग को अकेले contrast-check करना — background के बिना अर्थ नहीं | Straight vs premultiplied confuse करना; transparent black से fade में काला fringe; encoded vs linear space का चुनाव छिपाना |
| HDR PQ values | Perceptual Quantizer (SMPTE ST 2084) | Dolby, SMPTE ST 2084 2014; ITU BT.2100 2016 (https://en.wikipedia.org/wiki/Perceptual_quantizer) | Signal 0–1 = absolute luminance 0–10,000 cd/m²; Rec2020 primaries के साथ चलता है | Signal 0–1, 10/12-bit आम | अलग से | Rec2020 + HDR luminance range | Perceptual quantizer, absolute | PQ decode → linear Rec2020 (absolute) → XYZ → P2; SDR के लिए tone mapping ज़रूरी | 10-bit में banding लगभग नहीं | Video/image HDR में; CSS color में सीधा PQ function नहीं — UNKNOWN CSS HDR token का final रूप | Video/photo HDR tools | HDR video/photo | HDR content pipeline | UI token — SDR token HDR screen पर tone-map होगा, PQ value store करना आज बेमतलब है | PQ signal को gamma समझना; 1.0 = "white" मानना — 1.0 = 10,000 nits है, diffuse white ~203 nits के आसपास रखा जाता है (https://colourwise.app/digital-colour/hdr-and-sdr) |
| HDR HLG values | Hybrid Log-Gamma (ARIB STD-B67) | BBC + NHK; ITU BT.2100 (https://www.aicassindra.com/blogs/video/video_hdr.html) | Scene-relative transfer: नीचे sqrt, ऊपर log; display peak के हिसाब से scale, SDR-compatible | Signal 0–1 relative | अलग से | Rec2020 | Scene-referred, relative | HLG inverse OETF → scene linear → OOTF (system gamma) → XYZ → P2 | 10-bit आम | Broadcast/video में | Broadcast tools | Live broadcast HDR | Live/broadcast HDR | UI token; PQ से mix करना | HLG को absolute समझना — वही signal अलग peak वाली screen पर अलग luminance देगा, यही उसका design है |


## 10. Verdict — source of truth किस unit में रखें, और क्यों (proof के साथ)

### 10.1 फैसला

1. **Authoring: OKLCH।** इंसान के लिए L (lightness), C (रंग की ताक़त), h (hue family) सबसे साफ़ हैं; equal L step लगभग equal दिखने वाला step देता है और hue linearity Lab/LCh से बेहतर है (https://bottosson.github.io/posts/oklab/ ; https://glossary.cloud/terms/color-space/)।
2. **Storage / single source of truth: OKLab rectangular float (L, a, b) + alpha + metadata** (role, mode, gamut intent, authored OKLCH का snapshot अगर चाहिए)। वजह:
   - Polar रूप में achromatic रंग का hue powerless होता है — storage में h = 0 लिखना झूठा data है और interpolation बिगाड़ता है (हमारा मौजूदा bug §1.3)। Rectangular में यह समस्या ही नहीं: a = b = 0 पूरा सच है।
   - ΔEOK, mixing, gradient — सब rectangular में सीधी Euclidean रेखा है (https://www.w3.org/TR/css-color-4/)।
   - OKLCH चाहिए तो वह OKLab से exact derive होता है (C = √(a²+b²), h = atan2(b,a)); उल्टा भी exact है सिवाय powerless hue के (https://bottosson.github.io/posts/oklab/)।
   - अगर team OKLCH ही store करना चाहे तो शर्त: hue `number | null` हो (null = powerless), 0 कभी default न हो। यह छोटा बदलाव है, पर नियम पक्का होना चाहिए।
3. **HEX: सिर्फ़ derived export/fallback।** Proof:
   - HEX sRGB-only है — P3 रंग HEX में आते ही gamut-map होकर बदल जाता है, original वापस नहीं मिलता (https://www.w3.org/TR/css-color-4/)।
   - 8-bit quantization: एक byte का फ़र्क़ contrast pass/fail बदल देता है (#767676 pass, #777777 fail — existing spec §4.3, WCAG https://www.w3.org/TR/WCAG22/)। Storage HEX हो तो solver की float precision हर save पर कटेगी।
   - Alpha भी byte है: 0.5 alpha HEXA में 128/255 = 0.50196 बन जाता है।
   - DTCG 2025.10 खुद यही कहता है: structured color object (colorSpace + components + alpha) असली value है, `hex` सिर्फ़ optional fallback है (https://www.w3.org/community/reports/design-tokens/CG-FINAL-color-20251028/)। हमारा DTCG adapter पहले से ऐसा ही करता है — सही है।
4. **जहाँ HEX मांगा जाए वहाँ HEX दो, label के साथ:** MUI colors.json (Founder decision, existing spec §8), Figma variables, Android `Color(0xFF…)`, Apple colorset sRGB — इनमें gamut-mapped sRGB hex + honesty label ("wide-gamut रंग यहाँ map हुआ")। यह हार नहीं, सही interchange है।
5. **Precision नियम:** storage float64; serialize करते समय L/a/b/C 4–5 decimal, h 2 decimal। ΔEOK JND 0.02 है (https://www.w3.org/TR/css-color-4/), इसलिए 4 decimal visual रूप से exact है; उससे ज़्यादा digit सिर्फ़ noise दिखाते हैं, ख़ासकर low-chroma hue में।

### 10.2 HEX storage vs OKLCH authoring — final

| सवाल | जवाब |
|---|---|
| HEX storage रखे तो क्या मिलेगा? | हर tool से compatibility, छोटा string, diff आसान |
| HEX storage का नुकसान? | P3 रंग हमेशा के लिए खोया, float precision कटी, alpha byte बना, ramp math के लिए हर बार decode, hue/lightness का अर्थ ग़ायब |
| OKLCH authoring + OKLab storage का फ़ायदा? | Perceptual ramp, wide gamut सुरक्षित, ΔE/mixing सीधा, DTCG/CSS से सीधा मेल |
| इसका नुकसान? | कुछ tools (Figma variables, MUI) को hex देना पड़ेगा — adapter वह काम करता है; designer को OKLCH सीखना पड़ेगा |
| **Final verdict** | **OKLCH authoring + OKLab/OKLCH-float storage; HEX सिर्फ़ export/fallback।** उल्टा करना (HEX truth, OKLCH view) wide-gamut और precision दोनों हमेशा के लिए काट देगा — यह one-way door है। |

## 11. Current system को challenge — सही / आधा / गलत + migration cost

Current system (code से verify): OKLCH authoring, CSS vars में `oklch()` values light/dark/high-contrast modes के `[data-theme]` blocks में, MUI/Figma/Android/Apple में hex, DTCG में structured OKLCH + hex fallback।

| हिस्सा | Verdict | सबूत / वजह | Migration cost |
|---|---|---|---|
| OKLCH authoring | **सही** | §10.1; browser + DTCG + Tailwind v4 सब इसी दिशा में हैं | — |
| HEX export जहाँ मांगा जाए | **सही** | MUI/Figma/Android की असली सीमा यही है; honesty label मौजूद है | — |
| CSS vars में `oklch()` | **आधा-सही** | 2023+ browsers में चलता है, पर hex fallback line नहीं है — पुराना browser var को invalid मानेगा। Spec §8.4 खुद "hex fallback पहले line में" कहता है, adapter वह नहीं करता | **छोटा:** adapter में हर var से पहले hex line; snapshot test update |
| Light/dark modes | **आधा-सही** | `[data-theme]` blocks काम करते हैं, पर `light-dark()` + `color-scheme` वाला आधुनिक रास्ता नहीं है; दोनों साथ चल सकते हैं | **छोटा-मध्यम:** optional `light-dark()` export जोड़ना, पुराना रखना |
| P3 | **आधा-सही** | `oklch()` value खुद P3 रंग व्यक्त कर सकती है और browser gamut-map करता है, पर explicit `color(display-p3 …)` + `@media (color-gamut: p3)` pattern और P3 badge export में नहीं है; sRGB-only user को पता नहीं चलता रंग map हुआ | **मध्यम:** P3 var block + media query + loss report; solver/badge पहले से gamut जानता है |
| Achromatic hue = 0 | **गलत** | CSS में hue powerless है; h = 0 interpolation/gradient को red की ओर खींचेगा (§1.3) | **मध्यम:** type में `h: number \| null` या storage OKLab; formatter `none` लिखे; tests |
| Parser में channel clamp | **गलत** | CSS में out-of-range valid है; `color(display-p3 …)` का wide-gamut data चुपचाप कटता है (§1.3) | **छोटा:** clamp हटाओ, gamut mapping सिर्फ़ render/export पर |
| Parser coverage | **आधा-सही** | hsl/lab/lch/oklab/color(srgb,display-p3) है; hwb, named, transparent, बाकी color() spaces, relative, color-mix, light-dark नहीं | **मध्यम:** hwb + named + transparent आसान; बाकी color() spaces के लिए a98/prophoto/rec2020/xyz matrices चाहिए |
| `contrast-color()` न use करना | **सही (अभी)** | 2026 में ship हुआ पर सिर्फ़ black/white, mid-tone guarantee नहीं, fallback ज़रूरी; हमारा validator exact pair check करता है जो इससे मज़बूत है | **छोटा (optional):** export में fallback के साथ on-color के लिए दे सकते हैं, gate नहीं बनेगा |
| CMYK/Pantone claim न करना | **सही** | बिना ICC profile/licensed library के कोई भी number झूठ होगा; device-cmyk browser में चलता भी नहीं | — |
| HCT को core न बनाना | **सही** | HCT Material का system है; core में लाने से दो hue/chroma scale, दो truth। Mapping label सही है | — |

**कुल migration तस्वीर:** कोई rewrite नहीं चाहिए। तीन छोटे fix (hex fallback line, parser clamp हटाना, spec §11 stale text update) + एक मध्यम fix (powerless hue) + दो optional जोड़ (light-dark export, P3 block)। Source of truth बदलने की ज़रूरत नहीं — वह पहले से सही दिशा में है, बस hue-null वाला छेद बंद करना है।

**Checklist (Section 4):** [x] 84 rows, सारे नामित units [x] source-of-truth verdict proof सहित

---

## 5. Formula sheet — copy-ready + numeric examples

## 1. sRGB gamma encode / decode (transfer function)

**मतलब:** hex/byte value "encoded" है, असली light नहीं। सारा math linear
light में होता है, इसलिए पहले decode, अंत में encode।

```text
decode (encoded c → linear), c ∈ [0,1]:
  c ≤ 0.04045  ?  c / 12.92
               :  ((c + 0.055) / 1.055) ^ 2.4

encode (linear c → encoded):
  c ≤ 0.0031308 ?  12.92 · c
                :  1.055 · c^(1/2.4) − 0.055

sign-preserving रूप (out-of-gamut negative channel के लिए, CSS sample code):
  decode(c) = sign(c) · decode(|c|)   [ऊपर वाला formula |c| पर]
  encode(c) = sign(c) · encode(|c|)
```
Source: https://www.w3.org/TR/css-color-4/ (§10, sample code)। Display-P3 भी
यही curve use करता है (primaries अलग हैं, curve वही)।

**Numeric example (compute किया):**
- Byte 128 → c = 128/255 = 0.501961 → decode:
  ((0.501961+0.055)/1.055)^2.4 = (0.527972)^2.4 = **0.215861**।
  यानी `#808080` आधी light नहीं, सिर्फ ~21.6% light है।
- उल्टा: linear 0.5 → encode: 1.055·0.5^(1/2.4) − 0.055 = **0.735357**
  → byte 0.735357·255 = 187.5 → **188** (`#BCBCBC`)। आधी light का gray 188 है, 128 नहीं।
- Threshold जाँच: 0.04045/12.92 = 0.00313080 और power branch से
  ((0.04045+0.055)/1.055)^2.4 = 0.00313081 — दोनों branch threshold पर मिलते
  हैं (फर्क ~2e-9, constants rounded हैं इसलिए exact नहीं)।
- Negative: decode(−0.5) = −0.214041 (ध्यान: −0.215861 नहीं! sign-preserving
  extension odd function नहीं है, क्योंकि +0.055 offset sign के साथ नहीं पलटता)।
  फिर भी encode(decode(−0.5)) = −0.5 exact लौटता है, क्योंकि दोनों तरफ वही
  convention है।

**हमारे engine में गलती कहाँ हो सकती है:**
- `convert.ts:56–69` — formula और sign-preserving रूप दोनों सही हैं, engine
  output ऊपर के numbers से exact match (0.21586050011389926, 0.7353569830524495)।
- Risk: कोई caller negative encoded value को "असली sRGB" समझ ले — negative
  सिर्फ intermediate (out-of-gamut) के लिए है; hex बनाते समय `byte()`
  (`convert.ts:207–213`) clamp कर देता है, यानी जानकारी चुपचाप खोती है।
- Risk: gamma 2.2 का shortcut (`c^2.2`) कहीं घुस जाए तो dark colors में बड़ा
  फर्क आएगा; engine में ऐसा नहीं है (grep से confirm, सिर्फ piecewise है)।

## 2. Linear sRGB ↔ CIE XYZ (D65)

**मतलब:** XYZ सब conversions का बीच वाला station है; Y ही luminance है।
Matrix primaries (R 0.64,0.33; G 0.30,0.60; B 0.15,0.06) + D65 white
(x 0.3127, y 0.3290) से बना है। Full-precision matrix use करो; 4-decimal
वाला rounded matrix white को exact [1,1,1] नहीं देता।

```text
linear sRGB → XYZ-D65:
[ X ]   [ 0.41239079926595934  0.357584339383878    0.1804807884018343  ] [ R ]
[ Y ] = [ 0.21263900587151027  0.715168678767756    0.07219231536073371 ] [ G ]
[ Z ]   [ 0.01933081871559182  0.11919477979462598  0.9505321522496607  ] [ B ]

XYZ-D65 → linear sRGB:
[ R ]   [  3.2409699419045213  -1.5373831775700935  -0.4986107602930033  ] [ X ]
[ G ] = [ -0.9692436362808798   1.8759675015077206   0.04155505740717561 ] [ Y ]
[ B ]   [  0.0556300796969936  -0.20397695888897657  1.0569715142428786  ] [ Z ]

D65 white XYZ = [0.3127/0.3290, 1, (1−0.3127−0.3290)/0.3290]
              ≈ [0.950456, 1, 1.089058]
```
Source: https://www.w3.org/TR/css-color-4/#color-conversion-code
(matrices primaries+white से recalculated; research-notes §1.3)।

**Numeric example:**
- Pure red, linear (1,0,0) → XYZ = matrix का पहला column =
  **(0.412391, 0.212639, 0.019331)**। Y = 0.212639 ≈ WCAG weight 0.2126 (rounded)।
- White linear (1,1,1) → XYZ = **(0.950456, 1.000000, 1.089058)** = D65 white, exact।
- Coral `#FF7F50`: linear (1, 0.212231, 0.080220) →
  X = 0.412391 + 0.357584·0.212231 + 0.180481·0.080220 = **0.502759**,
  Y = **0.370211**, Z = **0.120879**। Inverse लगाने पर linear वापस
  (1, 0.212231, 0.080220) — round-trip error < 1e-8।

**Engine में गलती कहाँ:**
- `convert.ts:233–242` matrices notes से exact match, engine output ऊपर जैसा ही।
- Risk (type-level): `types.ts:39–45` में `Xyz` का comment "D65 white" कहता
  है, पर `xyzD65ToD50()` भी वही `Xyz` type लौटाता है (`convert.ts:308`)।
  यानी D50 XYZ को गलती से D65 समझकर Lab में डालना compiler नहीं रोकेगा।
  White point type में encode नहीं है — यह misuse का सबसे आसान रास्ता है।
- Risk: gamma-encoded RGB को सीधे matrix में डाल देना (decode भूलना)।
  Engine के function नाम (`linearSrgbToXyz`) यह स्पष्ट करते हैं, अच्छा है।

## 3. XYZ D65 ↔ D50 — Bradford chromatic adaptation

**मतलब:** CSS में Lab/LCh D50 पर हैं, sRGB/P3 D65 पर। बीच में Bradford
adaptation चाहिए; बिना इसके Lab values गलत आएँगी (खासकर blue में)।

```text
XYZ-D65 → XYZ-D50:
[[ 1.0479298208405488,   0.022946793341019088, -0.05019222954313557 ],
 [ 0.029627815688159344, 0.990434484573249,    -0.01707382502938514 ],
 [-0.009243058152591178, 0.015055144896577895,  0.7518742899580008 ]]

XYZ-D50 → XYZ-D65:
[[ 0.9554734527042182,  -0.023098536874261423,  0.0632593086610217  ],
 [-0.028369706963208136, 1.0099954580058226,    0.021041398966943008],
 [ 0.012314001688319899,-0.020507696433477912,  1.3303659366080753 ]]
```
Source: https://www.w3.org/TR/css-color-4/#color-conversion-code ;
spec issue https://github.com/w3c/csswg-drafts/issues/9607

**Numeric example:**
- D65 white (0.950456, 1, 1.089058) → D50: **(0.964296, 1.000000, 0.825105)**,
  और D50 white की परिभाषा (x 0.3457, y 0.3585 से) = (0.964296, 1, 0.825105) — match।
- Red XYZ-D65 (0.412391, 0.212639, 0.019331) → XYZ-D50 =
  **(0.436066, 0.222493, 0.013924)**।
- Round-trip जाँच (मेरा compute): दोनों matrices का product identity से
  सिर्फ ~1.6e-7 तक अलग है; red/white/`#123456`/`#C89614` पर round-trip error
  ≤ 6e-8। **यानी research-notes §1.5 का "~1e-4 inexact" दावा इस matrix pair
  के लिए सही नहीं है** — असली inexactness white-point rounding से आती है
  (नीचे Lab में white का a,b ≈ 5e-6, 7e-6 आता है, 0 नहीं)। Contradiction §17 में।

**Engine में गलती कहाँ:**
- `convert.ts:296–317` matrices verbatim सही हैं।
- Risk: Bradford की जगह simple XYZ scaling (von Kries diagonal) या CAT02
  लगा देना — CSS से mismatch होगा। Engine सही है।
- Risk: adaptation दो बार लग जाना (Lab route में पहले से है, caller फिर
  लगाए)। `xyzToLab` नाम से पता नहीं चलता कि अंदर Bradford है — comment है
  (`convert.ts:350`), पर API नाम चुप है।

## 4. CIE Lab / LCh (D50, CSS रूप)

```text
D50 white: Xn = 0.3457/0.3585 ≈ 0.964296, Yn = 1, Zn = 0.2958/0.3585 ≈ 0.825105
ε (epsilon) = 216/24389 ≈ 0.008856;   κ (kappa) = 24389/27 ≈ 903.296;   κ·ε = 8

f(t) = t > ε ? t^(1/3) : (κ·t + 16)/116
fx = f(X/Xn), fy = f(Y/Yn), fz = f(Z/Zn)        [XYZ-D50 पर]
L* = 116·fy − 16        (0..100)
a* = 500·(fx − fy)      (green −, red +)
b* = 200·(fy − fz)      (blue −, yellow +)

Inverse:
fy = (L*+16)/116;  fx = fy + a*/500;  fz = fy − b*/200
xr = fx³ > ε ? fx³ : (116·fx − 16)/κ     (zr भी ऐसे ही)
yr = L* > 8 ? ((L*+16)/116)³ : L*/κ
X = xr·Xn, Y = yr·Yn, Z = zr·Zn

LCh: C* = √(a*² + b*²);  h = atan2(b*, a*) degrees, [0,360) में normalize
     a* = C*·cos(h),  b* = C*·sin(h)
```
Source: CIE 15 / CSS Color 4 §9 https://www.w3.org/TR/css-color-4/

**Numeric example — pure red:**
XYZ-D50 (0.436066, 0.222493, 0.013924) → ratios (0.452207, 0.222493, 0.016876)
→ f = (0.767563, 0.605953, 0.256498) →
L* = 116·0.605953 − 16 = **54.2905**;
a* = 500·(0.767563 − 0.605953) = **80.8049**;
b* = 200·(0.605953 − 0.256498) = **69.8910**।
LCh: C* = √(80.8049² + 69.8910²) = **106.8372**; h = atan2(69.891, 80.805) = **40.8577°**।
CSS में: `lab(54.29% 80.8 69.89)`, `lch(54.29% 106.84 40.86)`।
- White → Lab (100, ~0, ~0); `#808080` → L* **53.5850**, a*,b* ≈ 0।
- Dark branch example: t = −0.01 (negative XYZ ratio, out-of-gamut से आ सकता है)
  → f = (903.296·(−0.01)+16)/116 = 0.060061 → L* = −9.033। यानी Lab L*
  negative जा सकता है; clamp करना जानकारी खोना है।

**Engine में गलती कहाँ:**
- `convert.ts:319–381` formula, ε/κ, D50 white — सब सही; engine red Lab
  (54.290542, 80.804921, 69.891015) मेरे compute से match।
- Achromatic hue: `labToLch` में chroma < 1e-7 हो तो h = 0 (`convert.ts:362`)।
  पर white/gray का असली chroma ~8e-6 है (Bradford rounding), इसलिए engine
  white के लिए h ≈ 139° जैसा noise hue दे सकता है — C लगभग 0 है इसलिए
  रंग नहीं बिगड़ता, पर hue को "असली" समझकर interpolation/average करना गलत होगा।
  यही समस्या CVD output में दिखी (§15, deutan white h = 336.02°)।
- `parseColor` Lab L को 0..100 clamp करता है (`convert.ts:625`) पर फिर
  OKLCH L 1.002 जैसा >1 value लौटा सकता है, जबकि `oklch()` parse L को
  clamp01 करता है (`convert.ts:591`) — दो रास्तों का व्यवहार inconsistent है।

## 5. OKLab / OKLCH (Ottosson matrices)

```text
linear sRGB → LMS (M1), फिर cube root, फिर OKLab (M2):
M1 = [[0.4122214708, 0.5363325363, 0.0514459929],
      [0.2119034982, 0.6806995451, 0.1073969566],
      [0.0883024619, 0.2817188376, 0.6299787005]]
l' = ∛l, m' = ∛m, s' = ∛s        [negative पर real cube root: sign·|x|^(1/3)]
M2 = [[ 0.2104542553,  0.7936177850, -0.0040720468],
      [ 1.9779984951, -2.4285922050,  0.4505937099],
      [ 0.0259040371,  0.7827717662, -0.8086757660]]
[L,a,b]ᵀ = M2 · [l',m',s']ᵀ

Inverse (OKLab → linear sRGB):
M2⁻¹ = [[1,  0.3963377774,  0.2158037573],
        [1, -0.1055613458, -0.0638541728],
        [1, -0.0894841775, -1.2914855480]]
[l',m',s']ᵀ = M2⁻¹ · [L,a,b]ᵀ;   l = l'³, m = m'³, s = s'³
M1⁻¹ = [[ 4.0767416621, -3.3077115913,  0.2309699292],
        [-1.2684380046,  2.6097574011, -0.3413193965],
        [-0.0041960863, -0.7034186147,  1.7076147010]]
[R,G,B]ᵀ = M1⁻¹ · [l,m,s]ᵀ

OKLCH: C = √(a²+b²); h = atan2(b,a)° ∈ [0,360);  a = C·cos h, b = C·sin h
```
Source: Ottosson https://bottosson.github.io/posts/oklab/ (2020-12-23;
matrices 2021-01-25 को higher precision से update — पुराने constants मत लो),
CSS Color 4 https://www.w3.org/TR/css-color-4/

**Numeric example — pure red, linear (1,0,0):**
lms = M1 का पहला column = (0.412221, 0.211903, 0.088302);
cube roots = (0.744235, 0.596183, 0.445305);
L = 0.210454·0.744235 + 0.793618·0.596183 − 0.004072·0.445305 = **0.627955**;
a = **0.224863**; b = **0.125846**।
OKLCH: C = √(0.224863²+0.125846²) = **0.257683**; h = atan2(0.125846, 0.224863) = **29.2339°**।
यानी `oklch(0.627955 0.257683 29.2339)`।
Inverse जाँच: OKLab (0.627955, 0.224863, 0.125846) → l'm's' =
(0.744235, 0.596182, 0.445305) → cube → M1⁻¹ → linear (0.999998, 0, 0)
(6-decimal rounded input की वजह से 2e-6 की कमी)।
- Coral `#FF7F50` → OKLab (0.735113, 0.128225, 0.108538),
  OKLCH (0.735113, 0.167994, 40.2467°)।
- `#808080` → L 0.599871, C 0, hue powerless।

**Engine में गलती कहाँ:**
- `convert.ts:104–161` चारों matrices exact सही; `Math.cbrt` negative पर
  real root देता है, सही है (`Math.pow(x, 1/3)` negative पर NaN देता — engine
  वह गलती नहीं करता)।
- Achromatic threshold 1e-7 (`convert.ts:137,142`) बहुत छोटा है: matrix
  rounding से chroma ~1.7e-7 तक का noise आता है, इसलिए white/gray पर
  बेकार का hue (336°, 313°) निकलता है (§15)। CSS में ऐसे hue `none`
  (powerless) होता है; engine h=0 या noise hue देता है, `none` कभी नहीं।
  Interpolation में यह फर्क पड़ता है: powerless hue दूसरे रंग का hue लेता है,
  h=0 लाल की तरफ खींचता है।
- Negative chroma चुपचाप 0 हो जाता है (`convert.ts:147,368`) — CSS में
  negative chroma clamp ही होता है, पर caller को पता नहीं चलता कि input बदला।
- `formatOklch` achromatic पर भी `oklch(0.5999 0 0)` छापता है, `none` नहीं
  (`convert.ts:645–654`) — parseable है, पर CSS serialization से अलग है।

## 6. HSL / HSV (HSB) / HWB

तीनों gamma-encoded sRGB के ऊपर की geometry हैं, perception नहीं।
CSS में HSL और HWB हैं; **HSV CSS में नहीं है** (picker/design tool में है)।

```text
RGB (0..1 gamma) → HSL/HSV/HWB:
max = max(R,G,B), min = min(R,G,B), Δ = max − min
hue: Δ=0 → powerless (0 लिखते हैं)
     max=R → h = 60·(((G−B)/Δ) mod 6)
     max=G → h = 60·((B−R)/Δ + 2)
     max=B → h = 60·((R−G)/Δ + 4)
HSL: L = (max+min)/2;  S = Δ=0 ? 0 : Δ/(1 − |2L−1|)
HSV: V = max;          S = max=0 ? 0 : Δ/max
HWB: W = min;          B = 1 − max        [hue वही]

HSL → RGB: C = (1−|2L−1|)·S; X = C·(1−|((h/60) mod 2)−1|); m = L − C/2
           segment floor(h/60) mod 6 के हिसाब से (C,X,0)/(X,C,0)/(0,C,X)/
           (0,X,C)/(X,0,C)/(C,0,X) चुनो, हर channel में m जोड़ो।
HSV → RGB: C = V·S; X वही; m = V − C; segment वही।
HWB → RGB: W+B ≥ 1 → gray = W/(W+B), तीनों channel वही।
           वरना pure hue RGB (HSV h,100%,100%) लो:
           channel = pure·(1−W−B) + W
```
Source: CSS Color 4 §7–8 https://www.w3.org/TR/css-color-4/

**Numeric examples:**
- Coral `#FF7F50` = (1, 0.498039, 0.313725): max 1, min 0.313725, Δ 0.686275,
  h = 60·((0.498039−0.313725)/0.686275) = **16.114°**;
  HSL: L = 0.656863, S = 0.686275/(1−|2·0.656863−1|) = **100%**;
  HSV: V = 100%, S = **68.63%**; HWB: W = **31.37%**, B = **0%**।
  यानी `hsl(16.11 100% 65.69%)`, `hwb(16.11 31.37% 0%)`।
- `#3366CC` = (0.2, 0.4, 0.8): h = **220°**, HSL (60%, 50%), HSV (75%, 80%),
  HWB (20%, 20%)।
- Inverse: `hsl(210 50% 40%)`: C = (1−|0.8−1|)·0.5 = 0.4;
  X = 0.4·(1−|3.5 mod 2 −1|) = 0.2; m = 0.2; segment 3 → (0, X, C)+m =
  (0.2, 0.4, 0.6) = **`#336699`**।
- `hsv(210, 60%, 80%)`: C = 0.48, X = 0.24, m = 0.32 → (0.32, 0.56, 0.8)。
- `hwb(210 20% 30%)`: pure hue (0, 0.5, 1); channel = pure·0.5 + 0.2 =
  (0.2, 0.45, 0.7) = **`#3373B2`**। `hwb(210 60% 60%)`: W+B = 1.2 ≥ 1 →
  gray 0.6/1.2 = 0.5 → `#808080` (hue गायब)।

**Engine में गलती कहाँ:**
- सिर्फ `hslToRgb` है, वह भी private (`convert.ts:524–536`), सिर्फ
  `parseColor` के अंदर। **RGB→HSL, HSV दोनों तरफ, HWB दोनों तरफ —
  NOT IMPLEMENTED।** `parseColor('hwb(210 20% 30%)')` actual output: `null`
  (engine से verify किया)।
- `hslToRgb` formula ऊपर वाले से match करता है; S/L clamp01 होते हैं
  (CSS भी clamp करता है)।
- Risk: HSL L=50% का yellow और blue एक जैसे bright नहीं दिखते — HSL को
  ramp/contrast के लिए use करना ही गलती है; engine canonical OKLCH है, सही दिशा।

## 7. Relative luminance + WCAG contrast ratio

```text
हर channel c = byte/255 → linearize (§1 decode)
L (relative luminance) = 0.2126·Rlin + 0.7152·Glin + 0.0722·Blin   [0..1]
contrast ratio = (Llighter + 0.05) / (Ldarker + 0.05)               [1..21]
```
Thresholds (WCAG 2.2, W3C Recommendation): AA normal text **4.5:1**,
large text (≥18pt, या ≥14pt bold) **3:1** (SC 1.4.3); AAA normal **7:1**,
large **4.5:1** (SC 1.4.6); non-text UI/graphic **3:1** adjacent के against
(SC 1.4.11)। **Rounding up मना है:** 4.499:1 भी 4.5 के against fail है।
Inactive component / pure decoration / logotype exempt हैं; placeholder exempt नहीं।
Source: https://www.w3.org/TR/WCAG22/

**Numeric example:**
- Black L = 0, white L = 1 → ratio = 1.05/0.05 = **21:1** (maximum)।
- `#767676`: channel 118/255 = 0.462745 → linear 0.181164 → L = 0.181164
  (gray है, weights का sum 1) → vs white 1.05/0.231164 = **4.5422 → AA PASS**।
- `#777777`: linear 0.184475 → 1.05/0.234475 = **4.4781 → AA FAIL**।
  एक byte का फर्क pass/fail बदल देता है — इसलिए solver margin रखता है।
- Pure red: L = 0.2126 → vs white **3.9985** (normal text fail, large pass),
  vs black **5.252**।

**Engine में गलती कहाँ:**
- `metrics.ts:47–85` formula exact; engine output 21, 4.542225, 4.478089 —
  मेरे compute से match। WCAG text का पुराना threshold 0.03928 vs sRGB
  0.04045: engine 0.04045 use करता है, comment में दर्ज है (`metrics.ts:44–45`);
  practical फर्क नहीं पड़ता (कोई byte value दोनों के बीच नहीं पड़ती:
  10/255 = 0.03922, 11/255 = 0.04314)।
- **छिपा assumption:** translucent color की luminance के लिए engine उसे
  white पर composite कर देता है (`metrics.ts:50–53`)। API नाम से यह पता
  नहीं चलता; dark page पर यही color बिल्कुल अलग ratio देगा। Documented
  comment है, पर caller के लिए surprise है।
- `contrastRatio(a, b)` alpha के साथ order-dependent है (a = foreground,
  b के ऊपर composite; `metrics.ts:72–79`) — opaque पर symmetric है।
  मेरा test: red α0.6 vs blue α0.5 = 1.5157, उल्टा order = 2.4235।
  यह सही व्यवहार है, पर "ratio symmetric होता है" वाली आम धारणा यहाँ टूटती है।
- OKLCH input पहले gamut-map होता है (`toRenderedRgb`, `metrics.ts:30–39`) —
  यानी ratio rendered रंग का है, authored का नहीं। यही सही है, पर badge/
  report में यह कहना ज़रूरी है।

## 8. APCA Lc — formula, thresholds, license/status (ईमानदारी से)

**Status:** APCA (Accessible Perceptual Contrast Algorithm, Andrew Somers /
Myndex) **WCAG 2.2 का हिस्सा नहीं है**। WCAG 3 Working Draft है और उसका
contrast algorithm अभी तय नहीं हुआ। "WCAG 3 compliant" कहना गलत होगा।
**License:** royalty-free उपयोग सिर्फ **web content, self-illuminated display**
पर contrast predict करने के लिए; medical/clinical/human-safety/aerospace/
transportation/automotive/military उपयोग बिना written license मना है;
algorithm/constants बदलना मना है; APCA/SAPC trademark और compliance-naming
के नियम हैं; version current रखना ज़रूरी है। इसलिए engine में APCA core gate
नहीं बन सकता — ज़्यादा से ज़्यादा अलग optional advisory package, license note के साथ।
Sources: https://git.apcacontrast.com/documentation/minimum_compliance.html ,
https://raw.githubusercontent.com/Myndex/SAPC-APCA/master/LICENSE.md ,
https://www.w3.org/WAI/GL/task-forces/silver/wiki/Visual_Contrast_of_Text_Subgroup/APCA_model

**Formula (APCA-W3 0.0.98G-4g, apca-w3):** ध्यान — यह WCAG luminance नहीं है;
channel पर सीधा ^2.4 लगता है (piecewise sRGB curve नहीं), weights भी थोड़े अलग हैं।

```text
Y = 0.2126729·(R/255)^2.4 + 0.7151522·(G/255)^2.4 + 0.0721750·(B/255)^2.4
    [text और background दोनों के लिए अलग-अलग: Ytxt, Ybg]

soft clamp (near-black):  Y < 0.022  →  Y += (0.022 − Y)^1.414
|Ybg − Ytxt| < 0.0005  →  Lc = 0

dark text, light bg (Ybg > Ytxt):
  S = 1.14 · (Ybg^0.56 − Ytxt^0.57)
  Lc = S < 0.1 ? 0 : (S − 0.027) · 100          [positive]
light text, dark bg (Ybg < Ytxt):
  S = 1.14 · (Ybg^0.65 − Ytxt^0.62)
  Lc = S > −0.1 ? 0 : (S + 0.027) · 100         [negative]
```
**Guidance thresholds (|Lc|, font size/weight के साथ — अकेला number काफी नहीं):**
Lc 90 fluent body text preferred; 75 body text minimum; 60 content text
minimum; 45 large/heavy text + fine icons; 30 placeholder/other text absolute
minimum; 15 non-semantic non-text minimum, इससे नीचे invisible जैसा।
ये APCA authors की draft guidance है, W3C Recommendation नहीं।

**Numeric example (compute किया):**
- Black text / white bg: Ytxt = 0 → soft clamp 0.022^1.414 = 0.004531;
  Ybg = 1. S = 1.14·(1 − 0.004531^0.57) = 1.14·(1 − 0.04633) = 1.08718;
  Lc = (1.08718 − 0.027)·100 = **+106.04**।
- White text / black bg: exponents उल्टे (0.65/0.62) → Lc = **−107.88**।
  Polarity asymmetry यही है: वही जोड़ी, sign के साथ magnitude भी अलग।
- `#767676` text / white: Ytxt = (118/255)^2.4 = 0.157333 (weights sum 1);
  S = 1.14·(1 − 0.157333^0.57) = 0.74272; Lc = **+71.57**
  (WCAG में यही जोड़ी 4.5422 AA pass है; APCA guidance में body minimum 75 से नीचे)।
- White text / `#767676` bg: Lc = **−77.04**।

**Engine में स्थिति:** **NOT IMPLEMENTED** — core/validator में APCA है ही
नहीं (grep से confirm)। यह blueprint decision के हिसाब से सही है। अगर कभी
आए तो: constants बदलना license के खिलाफ है, इसलिए "अपना tuned APCA" नहीं
बन सकता; version pin + license note + advisory label तीनों ज़रूरी होंगे।
गलती का risk: APCA Y को WCAG luminance समझ लेना (^2.4 vs piecewise, weights
अलग) — दोनों के number mix मत करो।

## 9. ΔE family — CIE76 / CIE94 / CMC / CIEDE2000 / ΔEOK

सब "दो रंग कितने अलग दिखते हैं" मापते हैं, पर scale और valid उपयोग अलग है।
ΔE76/94/CMC/2000 Lab (आमतौर पर D65 industrial, CSS में D50) पर हैं;
ΔEOK OKLab पर है और scale ~100× छोटी है। **Numbers आपस में mix मत करो।**

### 9.1 CIE76 (ΔE\*ab)
```text
ΔE76 = √((L1−L2)² + (a1−a2)² + (b1−b2)²)
```
सबसे simple; saturated/blue क्षेत्र में फर्क बढ़ा-चढ़ाकर बताता है।
आज valid उपयोग: सिर्फ rough/legacy तुलना।

### 9.2 CIE94 (ΔE\*94)
```text
C1 = √(a1²+b1²), C2 = √(a2²+b2²);  ΔL = L1−L2;  ΔC = C1−C2
ΔH = √(max(0, (a1−a2)² + (b1−b2)² − ΔC²))
SL = 1;  SC = 1 + K1·C1;  SH = 1 + K2·C1     [C1 = reference की chroma]
ΔE94 = √((ΔL/(kL·SL))² + (ΔC/(kC·SC))² + (ΔH/(kH·SH))²)
graphic arts: kL=1, K1=0.045, K2=0.015, kC=kH=1
textiles:     kL=2, K1=0.048, K2=0.014, kC=kH=1
```
Reference/sample बदलने से जवाब बदल सकता है (quasimetric, symmetric नहीं)।
कुछ implementations C1 की जगह geometric mean √(C1·C2) लेकर symmetric बनाती
हैं — कौन-सा रूप है, यह लिखना ज़रूरी है, वरना दो tools के number नहीं मिलेंगे।

### 9.3 CMC(l:c)
```text
ΔL, ΔC, ΔH ऊपर जैसे;  h1 = reference hue (degrees)
SL = L1 < 16 ? 0.511 : 0.040975·L1/(1 + 0.01765·L1)
SC = 0.0638·C1/(1 + 0.0131·C1) + 0.638
F  = √(C1⁴/(C1⁴ + 1900))
T  = 164° ≤ h1 ≤ 345° ? 0.56 + |0.2·cos(h1+168°)| : 0.36 + |0.4·cos(h1+35°)|
SH = SC·(T·F + 1 − F)
ΔECMC = √((ΔL/(l·SL))² + (ΔC/(c·SC))² + (ΔH/SH)²)
CMC(2:1) textile acceptability, CMC(1:1) perceptibility/graphic arts।
```
Textile/dye industry का standard; reference-dependent, symmetric नहीं।

### 9.4 CIEDE2000 (ΔE00)
```text
C1 = √(a1²+b1²), C2 = √(a2²+b2²), C̄ = (C1+C2)/2
G = 0.5·(1 − √(C̄⁷/(C̄⁷ + 25⁷)))
a1' = a1(1+G), a2' = a2(1+G)
C1' = √(a1'²+b1²), C2' = √(a2'²+b2²)
h1' = atan2(b1, a1') mod 360 (C1'=0 → 0), h2' ऐसे ही
ΔL' = L2−L1;  ΔC' = C2'−C1'
Δh' = C1'C2'=0 ? 0 : (h2'−h1' को [−180,180] में wrap करो)
ΔH' = 2·√(C1'C2')·sin(Δh'/2)
L̄' = (L1+L2)/2;  C̄' = (C1'+C2')/2
h̄' = C1'C2'=0 ? h1'+h2'
     : |h1'−h2'| ≤ 180 ? (h1'+h2')/2
     : h1'+h2' < 360 ? (h1'+h2'+360)/2 : (h1'+h2'−360)/2
T = 1 − 0.17cos(h̄'−30°) + 0.24cos(2h̄') + 0.32cos(3h̄'+6°) − 0.20cos(4h̄'−63°)
Δθ = 30·exp(−((h̄'−275)/25)²);  Rc = 2·√(C̄'⁷/(C̄'⁷+25⁷))
SL = 1 + 0.015(L̄'−50)²/√(20+(L̄'−50)²);  SC = 1 + 0.045C̄';  SH = 1 + 0.015C̄'T
RT = −sin(2Δθ)·Rc
ΔE00 = √((ΔL'/SL)² + (ΔC'/SC)² + (ΔH'/SH)² + RT·(ΔC'/SC)(ΔH'/SH))
       [kL=kC=kH=1 मानकर; parametric रूप में हर term k से भाग होता है]
```
Source: CIE 142-2001; Sharma–Wu–Dalal 2005 (implementation notes + test data)
https://hajim.rochester.edu/ece/sites/gsharma/papers/CIEDE2000CRNAFeb05.pdf
Print/industrial tolerance का standard; metric नहीं है (triangle inequality
fail हो सकती है), blue rotation term RT इसकी पहचान है।

### 9.5 ΔEOK
```text
ΔEOK = √((L1−L2)² + (a1−a2)² + (b1−b2)²)     [OKLab में Euclidean]
JND ≈ 0.02 (CSS gamut mapping यही use करता है)
```
Source: CSS Color 4 https://www.w3.org/TR/css-color-4/

**Numeric examples (सब compute किए):**

Sharma test pair 1: Lab1 (50, 2.6772, −79.7751), Lab2 (50, 0, −82.7485)
(published ΔE00 = 2.0425):
- ΔE76 = √(0 + 2.6772² + 2.9734²) = **4.0011**
- CIE94 graphic arts: C1 = 79.8200, ΔC = −2.9285, ΔH = 2.7263,
  SC = 1+0.045·79.82 = 4.5919, SH = 2.1973 →
  √((−2.9285/4.5919)² + (2.7263/2.1973)²) = **1.3950**; textiles = **1.4230**
- CMC(2:1) reference=Lab1: SL = 1.0883, SC = 3.1274, F ≈ 1.0000,
  T = 0.5950, SH = 1.8609 → **1.7387**; reference उल्टा करने पर **1.7014**
  (asymmetry का सबूत); CMC(1:1) भी 1.7387 क्योंकि ΔL = 0 है।
- CIEDE2000 steps: G = 0.000065, C1' = 79.8200, C2' = 82.7485,
  h1' = 271.9222°, h2' = 270°, ΔC' = 2.9285, ΔH' = −2.7264,
  h̄' = 270.9611°, T = 0.6907, Δθ = 29.2271°, Rc = 1.9997,
  SL = 1, SC = 4.6578, SH = 1.8421, RT = −1.7042 →
  ΔE00 = **2.0425** — published value से exact match। ✓

Sharma near-neutral pair: (50, 2.49, −0.001) vs (50, −2.49, 0.0009)
(published ΔE00 = 7.1792): मेरा compute **7.1792** ✓; ΔE76 = 4.9800।
यह pair hue-mean के wrap-around को test करता है (h1' ≈ 359.98°, h2' ≈ 179.99°) —
यहीं सबसे ज़्यादा implementations गलत होती हैं।

Simple pair Lab (50,20,10) vs (55,25,5): ΔE76 = **8.6603**,
CIE94 GA = **7.0689**, CIE94 textiles = **5.6425**, CMC(2:1) = **7.2091**
(उल्टा reference 6.0264), CMC(1:1) = **8.2341**, ΔE00 = **6.9378**।
एक ही जोड़ी, छह अलग numbers — formula का नाम लिखे बिना ΔE बोलना बेकार है।

ΔEOK: pure red OKLab (0.627955, 0.224863, 0.125846) vs pure green
(0.866440, −0.233888, 0.179498) → ΔEOK = **0.519813** (≈26 JND, बहुत बड़ा फर्क)।

**कब कौन-सा valid है:**
| Formula | Valid उपयोग | मत use करो जब |
|---|---|---|
| ΔE76 | legacy/rough | कोई भी नया काम |
| CIE94 | graphic arts/textile tolerance, reference तय हो | symmetric distance चाहिए |
| CMC(l:c) | textile acceptability | screen/UI रंग |
| CIEDE2000 | print/industrial tolerance, Lab data | OKLCH ramp steps (scale/space अलग) |
| ΔEOK | screen, gamut mapping, ramp separation, CVD confusion | print tolerance claim |

**Engine में स्थिति:** सिर्फ ΔEOK implemented है (`metrics.ts:20–24`, सही;
engine red–green 0.5198128892674524 मेरे compute से match)।
**ΔE76/94/CMC/CIEDE2000 NOT IMPLEMENTED।** गलती के risk: (a) ΔEOK alpha को
पूरी तरह ignore करता है — transparent vs opaque same रंग का ΔEOK = 0 आएगा
(engine से verify); (b) JND 0.02 को "पहचाना जाएगा" समझना — यह सिर्फ
"फर्क दिख सकता है" की सीमा है, categorical/CVD threshold इससे कई गुना ऊपर
रखना पड़ता है (engine का 0.07 heuristic है, primary proof नहीं)।

## 10. CSS Color 4 gamut mapping — step-by-step

**समस्या:** authored OKLCH रंग screen (sRGB/P3) के बाहर हो सकता है।
CSS algorithm: OKLCH L और h पकड़ो, chroma binary-search से घटाओ, पर
channel-clipped रंग अगर ΔEOK < JND (0.02) के अंदर है तो वही accept कर लो।
इसलिए result **pure chroma reduction नहीं है** — L/h हल्का shift हो सकता है,
जान-बूझकर, ताकि chroma ज़्यादा न मरे।

```text
gamutMap(origin, destination):     # JND = 0.02, epsilon = 0.0001
1. destination के gamut limits नहीं हैं (XYZ, Lab, LCH, OKLab, OKLCH)
   → convert करके लौटा दो।
2. origin को OKLCH में बदलो।
   L ≥ 1 → destination white [1,1,1] (alpha रखा); L ≤ 0 → black [0,0,0]।
3. origin पहले से gamut में है → convert करके लौटा दो।
4. clip(color) = destination में convert करो, हर component को reference
   range [0,1] में clamp करो। delta = ΔEOK।
5. current = origin OKLCH; clipped = clip(current);
   E = delta(clipped, current); E < JND → clipped लौटा दो।
6. min = 0, max = origin chroma, min_inGamut = true;
   जब तक (max − min > epsilon):
     chroma = (min + max)/2; current = {L, chroma, h}
     अगर min_inGamut और current gamut में है: min = chroma; continue
     clipped = clip(current); E = delta(clipped, current)
     अगर E < JND:
        अगर (JND − E < epsilon): clipped लौटा दो
        वरना: min_inGamut = false; min = chroma
     वरना: max = chroma
7. clipped लौटा दो।
```
Source: CSS Color 4 §14 https://www.w3.org/TR/css-color-4/ (Binary Search
Gamut Map with Local MINDE)।

**Numeric example — `oklch(0.70 0.40 150)` → sRGB:**
- Raw linear sRGB = (−0.323181, 0.671430, −0.087294), gamma =
  (−0.603954, 0.838654, −0.326941) — दो channel negative, gamut से बाहर।
- Clip = (0, 0.838654, 0) = `#00D600`, जिसका OKLCH (0.7587, 0.2582, 142.4953°) —
  L 0.70→0.759, h 150°→142.5° बिगड़ गया; ΔEOK(clip, origin) = 0.159 > JND,
  इसलिए clip accept नहीं होगा।
- Binary search के बाद engine का actual result: rgb (0, 0.760678, 0.280818)
  = **`#00C248`**, mapped OKLCH (0.709143, 0.210391, 147.0649°)।
  L +0.009, h −2.94° shift हुआ, chroma 0.40→0.210 रहा — pure chroma
  reduction से ज़्यादा chroma बचा (वहाँ C सिर्फ 0.192778 रहता, §12)।
- ΔEOK(mapped, origin) = 0.1904।

**Engine में गलती कहाँ:**
- `gamut.ts:64–121` pseudocode से step-by-step match करता है; JND/epsilon सही।
- छोटा deviation: in-gamut check में `GAMUT_EPS = 1e-6` tolerance है
  (`gamut.ts:27,29–35`) — spec strict है। यह जान-बूझकर है (matrix round-trip
  error ~4e-7) और comment में दर्ज है; badge के लिए ईमानदार है क्योंकि
  1e-6 एक 8-bit step (1/255 ≈ 0.0039) से बहुत छोटा है।
- L ≥ 1 पर chroma कितनी भी हो, white ही आएगा; L ≤ 0 पर black
  (`gamut.ts:76–77`) — spec यही कहता है, पर UI में user को यह बताना चाहिए,
  वरना "मेरा रंग गायब हो गया" लगेगा। Engine test: `oklch(1 0.2 30)` → `#FFFFFF`।
- Negative chroma चुपचाप 0 (`gamut.ts:81`); alpha clamp01 (`gamut.ts:71`)।

## 11. Max-chroma binary search + cusp finding

**Max chroma:** fixed L,h पर सबसे बड़ी C जो gamut में रहे। आम तरीका binary
search है, **पर यह तभी सही है जब "C बढ़ाओ तो gamut से बाहर ही रहो" (monotonic)
सच हो। OKLCH में यह हमेशा सच नहीं है** — खासकर blue के पास chroma ray gamut
से बाहर जाकर फिर अंदर आती है, क्योंकि sRGB cube का OKLCH slice convex नहीं है।

```text
maxChroma(L, h):                    # engine का तरीका (gamut.ts:175-193)
  L ≤ 0 या L ≥ 1 → 0
  min = 0, max = 0.5
  40 बार: mid = (min+max)/2; inGamut(L,mid,h) ? min = mid : max = mid
  return min
# 40 iterations → resolution 0.5/2^40 ≈ 4.5e-13, ज़रूरत से कहीं ज़्यादा;
# असली सीमा inGamut की accuracy है, iterations नहीं।
```

**Numeric example (सही जगह):** L 0.70, h 150° → maxChroma = **0.192778**
(engine 0.1927780607, मेरा independent compute 0.1927780149 — फर्क GAMUT_EPS
1e-6 की वजह से)। उस बिंदु का रंग `#00BE58`।
L 0.628, h 29.2339° → 0.257639 (pure red की chroma 0.257683 के पास, L थोड़ा
ऊपर है इसलिए थोड़ा कम)। P3 में वही L,h → 0.287675 (P3 gamut बड़ा है)।

**Numeric example (गलत जगह — असली bug risk):** blue hue h = 264.052°,
L = 0.452014 (pure blue की L):
- C = 0.26 → gamut में; C = 0.2656 → बाहर (r = −6.3e-6);
  C = 0.28 → बाहर (r = −0.0076); C = 0.30 → बाहर; C = 0.31 → बाहर;
  **C = 0.313214 (pure blue) → फिर gamut में** (raw rgb ≈ (0,0,1))।
- Binary search पहले "बाहर" पर max नीचे ले आता है और **0.265592** लौटाता है,
  जबकि असली maximum कम-से-कम 0.313214 है — **~15% कम**।
- Engine actual: `maxChroma(0.452014, 264.052)` = 0.2655916427;
  `inSrgb(hexToOklch('#0000FF'))` = true। दोनों एक साथ सच हैं — यही proof है।

**Cusp:** fixed h पर वह (L, C) जहाँ chroma सबसे ज़्यादा हो — gamut की "नोक"।
Yellow की cusp हल्की (L ऊँचा), blue की गहरी (L नीचा), इसलिए एक ही
lightness/chroma curve सब hue पर copy करना गलत है।

```text
findCusp(h):                        # solver का तरीका (solver/src/index.ts:320-339)
  L = 0.02..0.98 step 0.01 पर maxChroma(L,h) scan करो, best रखो
  फिर bestL ± 0.01 में step 0.002 से refine करो
```
**Numeric examples (engine maxChroma से solver-style scan, मेरा run):**
| hue | cusp L | cusp C | टिप्पणी |
|---|---|---|---|
| 29.2339° (red) | 0.628 | 0.257639 | pure red के पास ✓ |
| 142.4953° (green) | 0.866 | 0.294677 | pure green L 0.866440 C 0.294827 के पास ✓ |
| 264.052° (blue) | 0.490 | 0.287658 | **गलत** — असली cusp L≈0.452, C≈0.313214 (pure blue) |
| 109° (yellow) | 0.962 | 0.208680 | हल्की cusp, जैसा होना चाहिए ✓ |
| 90° | 0.862 | 0.176156 | |
| 195° (cyan) | 0.904 | 0.154254 | |

**Engine में गलती कहाँ:**
- `gamut.ts:175–193` binary search monotonicity मानता है — blue क्षेत्र में
  टूटता है (ऊपर proof)। असर: blue family की chroma budget ~15% कम, ramp
  ज़रूरत से फीका; categorical pool (`categorical.ts:72`) भी इसी से cap होता है।
  सही तरीका: chroma ray पर scan + local refine, या gamut boundary को
  geometric रूप से solve करना — binary search अकेला काफी नहीं।
- Solver `findCusp` cache key = rounded hue (`solver/src/index.ts:322`):
  h = 264.4 और 264.6 दोनों का cusp एक ही cache entry से आएगा, पर लौटाया
  गया `h` असली वाला होगा — L/C पड़ोसी hue के, label अपने hue का।
  `cappedMaxChroma` key में L 3-decimal, h 1-decimal round होता है
  (`solver/src/index.ts:309`) — पास-पास के L/h एक ही value साझा करते हैं।
  छोटा फर्क है, पर "exact" claim के साथ नहीं चलता।
- Cusp scan step 0.01 → refine 0.002: cusp L की resolution ±0.002 है;
  इससे महीन दावा मत करो।

## 12. Chroma-reduction vs lightness-shift vs clip — numeric तुलना

तीन रणनीतियाँ, एक ही out-of-gamut रंग `oklch(0.80 0.22 30)` (raw gamma
rgb (1.193600, 0.476065, 0.383692), R channel बाहर):

| रणनीति | क्या पकड़ता है | Result hex | Result OKLCH | ΔEOK origin से |
|---|---|---|---|---|
| Clip (channel clamp) | कुछ नहीं | `#FF7962` | (0.7295, 0.1677, 31.66°) | 0.0880 |
| Pure chroma-reduction | L, h exact | `#FFA191` | (0.8000, 0.1149, 30°) | 0.1051 |
| CSS Color 4 (JND/clip) | L, h लगभग | `#FF9A88` | (0.7855, 0.1253, 30.87°) | 0.0959 |
| Lightness-shift | C, h exact | `#FF4A37` | (0.667, 0.2200, 30°) | 0.1330 |

पढ़ने का तरीका:
- Clip का ΔEOK सबसे छोटा है, पर L 0.80→0.7295 गिर गया — ramp में step का
  क्रम (lightness ladder) टूटेगा। ΔE छोटा होना ही काफी नहीं है।
- Pure chroma-reduction L/h exact रखता है, पर chroma 0.22→0.1149, लगभग
  आधा — रंग फीका पड़ता है।
- CSS बीच का रास्ता है: L हल्का-सा (−0.0145) गिरा, chroma pure से ज़्यादा बचा।
- Lightness-shift chroma पूरा बचाता है पर L 0.80→0.667, बहुत गहरा — step
  का काम ही बदल गया।
- और कभी-कभी lightness-shift संभव ही नहीं: `oklch(0.70 0.40 150)` की
  C=0.40 किसी भी L पर sRGB में नहीं आती (scan से confirm) — वहाँ chroma
  घटाना ही एकमात्र रास्ता है।

**Engine में स्थिति:** CSS algorithm implemented है (§10)। Pure
chroma-reduction `maxChroma` से बन सकता है पर blue में गलत होगा (§11)।
Lightness-shift implemented नहीं है — और ramp के लिए वह गलत चुनाव भी होगा,
क्योंकि lightness ही step की पहचान है।

## 13. Alpha compositing (source-over)

```text
premultiplied रूप (सही सामान्य formula):
  outA = fa + ba·(1 − fa)
  outChannel = (fg·fa + bg·ba·(1 − fa)) / outA        [outA = 0 → transparent black]
opaque bg (ba = 1) पर सरल रूप:
  out = fa·fg + (1 − fa)·bg
```
**किस space में?** यही असली सवाल है। Physics कहता है linear light में जोड़ो।
पर browser CSS colors को **gamma-encoded sRGB में premultiplied** composite
करता है — screen पर वही दिखता है। Contrast/rendered value के लिए browser
वाला व्यवहार ही सच है; linear composite "ज़्यादा सही physics" है पर screen
से match नहीं करेगा। दोनों के number अलग हैं, इसलिए कौन-सा use किया, लिखना ज़रूरी है।

**Numeric example:**
- 50% black over white: gamma composite = 0.5 → `#808080`;
  linear composite = linear 0.5 → encode 0.735357 → `#BCBCBC`।
  Browser में पहला दिखेगा।
- Red α=0.6 over blue (opaque): gamma = (0.6, 0, 0.4) → `#990066`;
  linear = (0.6, 0, 0.4) linear → encode (0.797738, 0, 0.665185) → `#CB00AA`।
- दोनों translucent: fg red α0.6, bg blue α0.5 → outA = 0.6 + 0.5·0.4 = 0.8;
  gamma channels = ((1·0.6+0)/0.8, 0, (0+1·0.5·0.4)/0.8) = (0.75, 0, 0.25), α 0.8।

**Engine में गलती कहाँ:**
- `metrics.ts:99–114` gamma space में composite करता है — browser से match,
  पर `docs/color-science-spec.md` §4.5 कहता है "linear light में सही"।
  **Doc और code एक-दूसरे से उल्टा कह रहे हैं** (§17 contradiction)।
  फैसला: rendered/contrast के लिए gamma (code सही), doc का वाक्य ठीक होना चाहिए।
- Alpha token का contrast bg के बिना बोला ही नहीं जा सकता — engine
  `relativeLuminance` में white assume कर लेता है (§7), यह assumption
  report में दिखना चाहिए।

## 14. color-mix() percentage normalization

CSS Color 5 (Working Draft — draft है, पर browsers ship कर चुके हैं;
ship होना standard होना नहीं है)। https://www.w3.org/TR/css-color-5/

```text
color-mix(in <space>, color1 p1%, color2 p2%):
1. दोनों % omitted → 50% / 50%।
2. एक omitted → दूसरा = 100% − दिया हुआ।
3. दोनों दिए, sum > 100% → scale करके sum 100% करो (alpha multiplier नहीं)।
4. दोनों दिए, sum < 100% → sum alpha multiplier बनता है (sum/100),
   फिर % scale करके 100% करो। अंत में result alpha × alpha multiplier।
5. Negative % मना है; हर % 0..100 में।
   [पुराने draft में sum = 0 invalid था; नए draft (multi-color) में
    0%/0% से alpha 0 और 50/50 mix आता है — version पर निर्भर, §17।]

Mixing premultiplied alpha में होता है:
  हर रंग के components को उसके alpha से गुणा करो, weighted average लो,
  फिर result alpha से भाग देकर un-premultiply करो।
  Hue वाले space में hue interpolation method (shorter/longer/…) लागू होता है,
  powerless hue (achromatic) दूसरे रंग का hue लेता है।
```

**Numeric examples:**
- `color-mix(in srgb, red 30%, blue 30%)`: sum 60 < 100 → normalize 50/50,
  alpha multiplier 0.6 → rgb(50% 0% 50% / 0.6)। `red 80%, blue 80%` →
  वही 50/50 पर alpha 1। दोनों एक नहीं हैं।
- Spec example: `color-mix(in srgb, rgb(100% 0% 0% / 0.7) 20%, rgb(0% 100% 0% / 0.2) 60%)`:
  sum 80 → weights 25%/75%, alpha multiplier 0.8।
  Premultiplied: red (0.7,0,0), green (0,0.2,0);
  mix = (0.7·0.25, 0.2·0.75, 0) = (0.175, 0.150, 0);
  alpha = 0.7·0.25 + 0.2·0.75 = 0.325;
  un-premultiply: (0.175/0.325, 0.150/0.325, 0) = (0.538462, 0.461538, 0);
  अंत में alpha = 0.325 · 0.8 = **0.26**।
  Premultiply भूलने पर (0.25, 0.75, 0) आता है — बिल्कुल अलग रंग।
- `color-mix(in lch, purple 30%, plum 30%)` = `lch(51.51% 52.21 325.8 / 0.6)`
  (spec का अपना example)।

**Engine में स्थिति:** **NOT IMPLEMENTED** — `parseColor` color-mix नहीं
समझता, कोई mix function core में नहीं है। गलती के risk जब बने:
(a) sum < 100% पर alpha multiplier भूलना; (b) premultiply भूलना;
(c) hue को सीधा average करना (350° और 10° का average 180° नहीं, 0° है —
shorter arc); (d) achromatic hue को 0 मानकर लाल की तरफ खींचना (§5 वाली
powerless समस्या यहाँ काटेगी)।

## 15. CVD simulation — Brettel / Viénot / Machado + types

### 15.1 Types (सादा मतलब)
| Type | Cone | असर |
|---|---|---|
| Protanopia / protanomaly | L absent / shifted | red–green confusion; red गहरा भी लगता है |
| Deuteranopia / deuteranomaly | M absent / shifted | red–green confusion (सबसे आम) |
| Tritanopia / tritanomaly | S absent / shifted | blue–yellow confusion; बहुत rare, अक्सर acquired |
| Achromatopsia | कोई cone काम नहीं | सिर्फ lightness; बहुत rare |

`-opia` = dichromacy (cone absent), `-omaly` = anomalous trichromacy
(cone shifted, severity 0..1)। Simulation diagnosis नहीं है।

### 15.2 Machado, Oliveira & Fernandes 2009 (engine का model)
"A Physiologically-based Model for Simulation of Color Vision Deficiency",
IEEE TVCG 15(6), DOI 10.1109/TVCG.2009.113। Cone sensitivity shift पर आधारित;
हर type के 11 matrices, severity 0.0..1.0 step 0.1, **linear RGB** पर लगते हैं;
बीच की severity के लिए पास के दो matrices के बीच interpolate करो।
Severity 1.0 = dichromacy endpoint:
```text
protanopia:    [[ 0.152286,  1.052583, -0.204868],
                [ 0.114503,  0.786281,  0.099216],
                [-0.003882, -0.048116,  1.051998]]
deuteranopia:  [[ 0.367322,  0.860646, -0.227968],
                [ 0.280085,  0.672501,  0.047413],
                [-0.011820,  0.042940,  0.968881]]
tritanopia:    [[ 1.255528, -0.076749, -0.178779],
                [-0.078411,  0.930809,  0.147602],
                [ 0.004733,  0.691367,  0.303900]]
```
पूरे 11×3 matrices Appendix A में हैं। **ईमानदारी:** authors खुद tritanopia
model करने का दावा नहीं करते (shift approximation है, असली tritanopia तक
नहीं पहुँचता) — tritan output हमेशा "approximate" label के साथ।

**Numeric example — pure red, linear (1,0,0), severity 1.0:**
matrix का पहला column ही जवाब है:
- protan: linear (0.152286, 0.114503, −0.003882) → clamp → encode → **`#6D5F00`**
  (गहरा olive; red गहरा भी हुआ — protan की पहचान)।
- deutan: (0.367322, 0.280085, −0.011820) → **`#A39000`** (हल्का olive)।
- tritan (approximate): (1.255528, −0.078411, 0.004733) → clamp (1, 0, 0.004733)
  → **`#FF000F`** (लगभग वही red — tritan में red–green axis बचा रहता है)।
- Pure green: protan `#FFE500`, deutan `#EFD63A`, tritan `#00F7D9`।
  Red और green दोनों protan/deutan में पीले-olive क्षेत्र में गिरते हैं —
  यही confusion है जिसे validator पकड़ता है।
- `#D62728`: protan `#615725`, deutan `#8B7C1F`, tritan `#EC002B`।
- White/gray: row sums ≈ 1 हैं, इसलिए gray gray ही रहता है (`#808080` → `#808080`)।
- Severity 0.5 (anomalous, Appendix A के matrices से) pure red:
  protan (0.458064, 0.092785, −0.007494) → `#B45600`;
  deutan → `#C37600`; tritan → `#FF0013`।
  Severity 0 = identity, 1 = dichromacy; बीच का रास्ता matrix interpolation है,
  identity से सीधा blend **नहीं** (वह अलग, कमज़ोर approximation है)।

### 15.3 Brettel–Viénot–Mollon 1997 / Viénot et al. 1999
Brettel 1997 (JOSA A 14(10):2647–2655, DOI 10.1364/JOSAA.14.002647)
**एक 3×3 matrix नहीं है**: linear RGB → LMS (Smith–Pokorny cone space),
फिर हर deficiency के दो confusion half-planes में से एक पर projection
(separating plane तय करता है कौन-सा), फिर वापस RGB। Half-planes neutral
axis + anchor stimuli से बनते हैं: protan/deutan anchors 475 nm (blue) और
575 nm (yellow); tritan anchors 485 nm (blue-green) और 660 nm (red)।
Tritan anchors एक acquired case पर आधारित हैं — data पतला है, यह कहना ज़रूरी है।
Source: http://vision.psychol.cam.ac.uk/jdmollon/papers/Dichromatsimulation.pdf

Viénot–Brettel–Mollon 1999: protan/deutan के half-planes लगभग एक ही plane
में हैं, इसलिए **सिर्फ protan/deutan** के लिए एक matrix काफी है;
**tritan के लिए single matrix गलत है**। बाज़ार में घूमते rounded matrices
(protan [[0.567,0.433,0],[0.558,0.442,0],[0,0.242,0.758]],
deutan [[0.625,0.375,0],[0.700,0.300,0],[0,0.300,0.700]]) की provenance
धुंधली है (Wickline/HCIRN परंपरा) और ये आमतौर पर gamma RGB पर लगाए जाते हैं —
दोनों बातें गलत हैं। Numeric फर्क: ऐसे matrix से pure red protan =
(0.567, 0.558, 0) → `#918E00`, जबकि Machado linear से `#6D5F00` —
एक ही "protanopia red" के दो बिल्कुल अलग जवाब। Core में ये matrices कभी नहीं।
Reference implementation: DaltonLens (MIT) https://github.com/DaltonLens/DaltonLens-Python
— code port करो तो MIT notice रखो; paper के matrices/method अपने code में
citation के साथ implement करना सबसे सुरक्षित रास्ता है।

### 15.4 Achromatopsia
कोई एक standard matrix नहीं है; आम तरीका रंग को उसकी lightness के gray से
बदलना है — पर कौन-सी lightness, इससे जवाब बदलता है:
- WCAG luminance gray: red L 0.2126 → encode 0.498440 → `#7F7F7F`;
  green 0.7152 → `#DCDCDC`; blue 0.0722 → `#4C4C4C`।
- OKLab L gray (linear ≈ L³): red L 0.627955 → `#888888`;
  green → `#D3D3D3`; blue → `#565656`।
दोनों "achromatopsia simulation" कहलाते हैं, जवाब अलग हैं — कौन-सा use
किया, label करना ज़रूरी है। असली achromatopsia में rod vision, light
sensitivity आदि भी होते हैं; gray conversion सिर्फ पहला approximation है।

**Engine में गलती कहाँ:**
- `cvd.ts:40–87` Machado severity-1.0 matrices exact सही, linear RGB पर,
  output clamp करके OKLCH — engine hex ऊपर के सारे examples से match
  (`#6D5F00`, `#A39000`, `#FF000F`, `#D62728` वाले भी)।
- **Anomalous trichromacy (severity < 1) NOT IMPLEMENTED** — API में severity
  parameter ही नहीं है; achromatopsia भी नहीं; Brettel/Viénot भी नहीं।
- Tritan "approximate" सिर्फ comment में है (`cvd.ts:12–14`), return type में
  कोई label/flag नहीं — UI तक यह सच पहुँचे, इसकी कोई गारंटी code नहीं देता।
- Achromatic noise hue: deutan white → OKLCH (1, 1.7e-7, **336.02°**),
  deutan `#808080` → h **313.09°** (engine actual)। Chroma लगभग 0 है,
  पर hue बेकार का है — §5 वाला 1e-7 threshold यहाँ काटता है। Categorical
  separation ΔEOK से मापता है इसलिए वहाँ असर नहीं, पर कोई hue पढ़े तो गुमराह होगा।
- Input OKLCH out-of-gamut हो तो linear channels clamp किए बिना matrix में
  जाते हैं, output clamp होता है (`cvd.ts:76–84`) — simulation rendered रंग
  की नहीं, authored की होती है। Validator semantic solids पर use करता है
  जो gamut में होते हैं, इसलिए practical असर छोटा है, पर API यह कहता नहीं।
- Categorical default palette का actual separation: min ΔEOK 0.102083,
  min CVD ΔEOK 0.064371 < threshold 0.07 → `passes: false`। यह ईमानदार
  reporting है (अच्छा), पर मतलब default 8-category palette अपने ही threshold
  पर fail है — यह बात छिपनी नहीं चाहिए।


## 16. Golden values table + engine actual output

तरीका: engine को `packages/core/src/index.ts` से tsx द्वारा import करके
चलाया (dist नहीं, source — ताकि stale build का शक न रहे)। "Expected" मेरे
independent Python compute / published value से है।

| Input | Expected | Engine actual | Match? |
|---|---|---|---|
| gamma decode 128/255 | 0.215861 | 0.21586050011389926 | ✓ |
| gamma encode 0.5 | 0.735357 | 0.7353569830524495 | ✓ |
| `#FF0000` OKLCH | (0.627955, 0.257683, 29.2339°) | (0.627955, 0.257683, 29.233885°) | ✓ |
| `#00FF00` OKLCH | (0.866440, 0.294827, 142.4953°) | (0.866440, 0.294827, 142.495339°) | ✓ |
| `#0000FF` OKLCH | (0.452014, 0.313214, 264.0520°) | (0.452014, 0.313214, 264.052021°) | ✓ |
| `#FFFFFF` OKLCH | (1, 0, powerless) | (1, 0, 0) | ✓ रंग; hue `none` नहीं |
| `#000000` OKLCH | (0, 0, powerless) | (0, 0, 0) | ✓ रंग; hue `none` नहीं |
| `#808080` OKLCH | (0.599871, 0, powerless) | (0.599871, 0, 0) | ✓ रंग; hue `none` नहीं |
| `#FF7F50` OKLab | (0.735113, 0.128225, 0.108538) | (0.735113, 0.128225, 0.108538) | ✓ |
| `#FF0000` Lab D50 | (54.2905, 80.8049, 69.8910) | (54.290542, 80.804921, 69.891015) | ✓ |
| `#FF0000` XYZ-D65 | (0.412391, 0.212639, 0.019331) | (0.412391, 0.212639, 0.019331) | ✓ |
| white XYZ-D65 | (0.950456, 1, 1.089058) | (0.950456, 1, 1.089058) | ✓ |
| contrast black/white | 21 | 21 | ✓ |
| contrast `#767676`/white | 4.5422 PASS | 4.542225 | ✓ |
| contrast `#777777`/white | 4.4781 FAIL | 4.478089 | ✓ |
| ΔEOK red–green | 0.519813 | 0.5198128892674524 | ✓ |
| gamut-map `oklch(0.70 0.40 150)` | `#00C248` (notes §1.9) | `#00C248`, mapped (0.709143, 0.210391, 147.0649°) | ✓ |
| gamut-map `oklch(0.65 0.30 30)` | — (मेरा compute: CSS result) | `#FF1300`, mapped (0.631707, 0.254124, 29.8969°) | दर्ज |
| gamut-map `oklch(0.55 0.30 264)` | — | `#1656FF`, mapped (0.537272, 0.256667, 263.7323°) | दर्ज |
| maxChroma(0.70, 150°) | 0.192778 | 0.1927780607 | ✓ (eps फर्क) |
| maxChroma(0.452014, 264.052°) | ≥ 0.313214 (pure blue gamut में) | **0.265592** | ✗ **गलत (§11)** |
| CVD protan `#FF0000` | `#6D5F00` | `#6D5F00` | ✓ |
| CVD deutan `#FF0000` | `#A39000` | `#A39000` | ✓ |
| CVD tritan `#FF0000` | `#FF000F` (approximate) | `#FF000F` | ✓ |
| CVD deutan `#FFFFFF` hue | powerless | **336.02°** (C 1.7e-7) | ✗ noise hue |
| composite 50% black/white | gamma: (0.5,0.5,0.5) | (0.5, 0.5, 0.5) | ✓ browser-रूप |
| parse `hsl(210 50% 40%)` | `#336699` → OKLCH ~(0.4993, 0.0987, 250.43°) | (0.499314, 0.098664, 250.433°) | ✓ |
| parse `hwb(210 20% 30%)` | `#3373B2` | **null** | ✗ NOT IMPLEMENTED |
| parse `oklch(70% 50% 150)` | C = 0.5·0.4 = 0.2 | (0.7, 0.2, 150°) | ✓ |
| parse `color(display-p3 1 0 0)` | OKLCH ~(0.6486, 0.2995, 28.96°) | (0.648574, 0.299485, 28.958°) | ✓ |
| Sharma pair 1 ΔE00 | 2.0425 published | engine में ΔE00 है ही नहीं; मेरा Python 2.0425 | — |
| APCA black/white | Lc +106.04 (मेरा compute) | engine में APCA नहीं | — |

निष्कर्ष: जो implemented है, उसके constants/formulas golden values से match
करते हैं — सिवाय maxChroma blue क्षेत्र और achromatic noise hue के।
Spec-text से literal golden vectors transcribe करना अब भी pending है
(research-notes §1.9 का सच बना हुआ है); ऊपर के expected values matrices से
compute किए गए हैं, spec के example text से copy नहीं।

## 17. Engine deviations — पूरी list (file + line)

गंभीरता क्रम में। "Deviation" = spec/doc से फर्क या bug risk; हर एक इस
session में code पढ़कर और/या चला कर verify किया गया है।

1. **[बड़ा] maxChroma binary search blue में गलत** — `packages/core/src/gamut.ts:175–193`।
   Monotonicity assumption टूटती है; `maxChroma(0.452014, 264.052)` = 0.265592
   जबकि C = 0.313214 gamut में है। असर: solver cusp (blue L 0.49/C 0.287658,
   असली ~0.452/0.313), blue ramp chroma budget, categorical cap
   (`categorical.ts:72`)। Fix दिशा: ray scan + refine या geometric boundary;
   सिर्फ binary search काफी नहीं। (§11)
2. **[मध्यम] Achromatic hue noise** — `convert.ts:137,142,362` threshold
   1e-7 बहुत छोटा; deutan white h = 336.02°, gray h = 313.09°। CSS powerless
   (`none`) की जगह noise/0 hue। Interpolation और hue-average में काटेगा। (§5, §15)
3. **[मध्यम] Alpha luminance का छिपा white assumption** — `metrics.ts:50–53`।
   Translucent रंग चुपचाप white पर composite। Dark surface पर ratio गलत होगा
   और caller को पता नहीं चलेगा। (§7)
4. **[मध्यम] Doc vs code: alpha compositing space** — spec §4.5 "linear में
   सही" vs `metrics.ts:94–110` gamma composite। Code browser से match है;
   doc ठीक होना चाहिए, या दोनों रूप नाम के साथ देने चाहिए। (§13)
5. **[मध्यम] NOT IMPLEMENTED list** — HSL inverse/RGB→HSL, HSV, HWB
   (parse भी null), ΔE76/94/CMC/CIEDE2000, APCA, color-mix, Machado
   severity < 1 (anomalous trichromacy), achromatopsia, Brettel/Viénot,
   named colors, `color()` के बाकी spaces (सिर्फ srgb/display-p3,
   `convert.ts:569`)। ये कमी है, गलती नहीं — पर claim में गिनना ज़रूरी है।
6. **[छोटा] parseColor clamp inconsistency** — `oklch()` L clamp01
   (`convert.ts:591`), `lab()` L clamp 0..100 के बाद OKLCH L 1.002 लौट सकता
   है (`convert.ts:624–625`, actual test); `color(srgb 2 0 0)` clamp होकर
   red बन जाता है (`convert.ts:572`) जबकि CSS `color()` out-of-range channel
   रखता है। Out-of-gamut जानकारी चुपचाप खोती है।
7. **[छोटा] `none` component → 0** — `convert.ts:463,476`। Powerless hue और
   missing component की जानकारी खो जाती है; color-mix/interpolation आएगा तो
   यह काटेगा।
8. **[छोटा] ΔEOK alpha ignore करता है** — `metrics.ts:20–24`; transparent
   vs opaque same रंग ΔEOK = 0 (verify किया)।
9. **[छोटा] XYZ type में white point नहीं** — `types.ts:39–45` comment D65,
   पर D50 XYZ भी वही type (`convert.ts:308–317`)। गलत route compiler नहीं रोकेगा।
10. **[छोटा] CVD tritan label सिर्फ comment में** — `cvd.ts:12–14`; return
    value में approximate flag नहीं। UI तक सच पहुँचने की गारंटी नहीं।
11. **[छोटा] Solver cusp/maxChroma cache rounding** —
    `packages/solver/src/index.ts:309,322` (L 3-decimal, h 1-decimal /
    rounded hue key); लौटाया L/C पड़ोसी hue का हो सकता है, label अपने hue का।
12. **[छोटा] Categorical default अपने threshold पर fail** —
    `categorical.ts:104,172`; actual minCvdDeltaE 0.064371 < 0.07,
    `passes: false` ईमानदारी से report होता है, पर default palette को
    "CVD-safe" कहना गलत होगा।
13. **[जानकारी] GAMUT_EPS 1e-6** — `gamut.ts:27`; spec से छोटा deviation,
    comment में दर्ज, badge के लिए ठीक।
14. **[जानकारी] Negative chroma / alpha चुपचाप clamp** — `convert.ts:147`,
    `gamut.ts:71,81`। CSS व्यवहार से मेल खाता है, पर silent है।
15. **[जानकारी] `rgbToDisplayP3` OKLCH route से** — `convert.ts:431–433`;
    XYZ direct route की जगह OKLCH होकर जाता है, extra rounding
    (white → (1.00000006, 0.99999996, 0.99999999))। रंग नहीं बिगड़ता,
    पर बेवजह का चक्कर है।

**सही पाया गया (evidence के साथ):** gamma piecewise + sign-preserving
(`convert.ts:56–69`), OKLab चारों matrices (`convert.ts:104–123`), XYZ/P3
matrices (`convert.ts:233–252`), Bradford (`convert.ts:296–305`), Lab ε/κ/D50
(`convert.ts:319–348`), gamut mapping pseudocode (`gamut.ts:64–121`),
WCAG luminance/ratio बिना rounding (`metrics.ts:47–85`), Machado severity-1.0
linear RGB पर (`cvd.ts:40–56,80–84`), hex byte rounding (`convert.ts:207–213`)।

**Checklist (Section 5):** [x] हर formula + compute किया example [x] golden values engine से verify [x] engine deviations file+line

---

## 6. Ramp science — verdict और curve numbers

## 2. Measure किए गए असली numbers (engine read-only चलाया)

Seeds: blue `#2563EB`, yellow `#EAB308`, red `#DC2626` (मुख्य तीन), साथ में green `#16A34A`, purple `#7C3AED`, gray `#808080` जाँच के लिए। हर seed पर gates: **pass 416, warn 5–6, fail 0** (warn = CVD/collision/disabled-legibility diagnostics)।

### 2.1 Solid step (9) और text actuals — light / dark

| Seed / mode | Solid 9 hex | Solid L / C / H | On-solid ratio | 11 on 1 | 11 on 3 (अपनी) | 12 on 1 | 8 on 1 |
|---|---|---|---|---|---|---|---|
| blue light | `#2762E2` | 0.536 / 0.204 / 263° | 5.18 (सफ़ेद label) | 6.31 | 5.57 | 11.97 | 3.23 |
| blue dark | `#2D67E2` | 0.548 / 0.198 / 263° | 4.91 | **10.97** | 10.28 | **16.17** | 3.12 |
| yellow light | `#A9810B` | 0.624 / 0.125 / 86° | 5.53 (काला label) | 5.81 | 5.14 | 11.85 | 3.23 |
| yellow dark | `#D3A211` | 0.738 / 0.148 / 86° | 8.48 (काला) | **10.95** | 10.30 | **16.16** | 3.10 |
| red light | `#E03934` | 0.601 / 0.204 / 27° | 4.56 (काला label!) | 6.16 | 5.39 | 12.28 | 3.23 |
| red dark | `#DF4039` | 0.605 / 0.198 / 27° | 4.68 (काला) | **10.63** | 9.96 | **15.99** | 3.15 |
| green light | `#209E4B` | 0.616 / 0.161 / 149° | 5.72 (काला) | 5.58 | 4.98 | 11.57 | 3.21 |
| purple light | `#793DE4` | 0.534 / 0.234 / 293° | 5.66 (सफ़ेद) | 6.58 | 5.80 | 12.27 | 3.23 |
| warning (blue seed) light | `#AD7C0B` | 0.620 / 0.126 / 80° | 5.37 (काला) | 5.86 | 5.19 | 11.88 | 3.21 |
| warning dark | `#D39917` | 0.720 / 0.144 / 80° | 7.89 (काला) | **10.93** | 10.21 | **16.10** | 3.15 |
| neutral light | `#6A737C` | 0.550 / 0.018 / 248° | 4.69 | 5.90 | 5.23 | 11.83 | 3.44 |
| neutral dark | `#848D97` | 0.640 / 0.018 / 248° | 5.91 (काला) | **10.98** | 10.25 | **16.19** | 3.26 |

पढ़ने की बातें:

- **Light text ठीक है**: 11 ≈ 5.6–6.6 (target 4.5 से ऊपर, आरामदायक margin), 12 ≈ 11.6–12.3। Hierarchy साफ़ है।
- **Dark text बिगड़ा है**: 11 ≈ 10.6–11.0, 12 ≈ 16.0–16.2। "Low-contrast" और "high-contrast" में सिर्फ़ ~5 ratio का फ़र्क़ है और दोनों ही AAA (7) से बहुत ऊपर हैं। वजह code में है: dark ladder में 11 का base L = 0.805 और 12 का 0.925 fixed है; repair सिर्फ़ तब चलता है जब fail हो — पास होने पर L नीचे (नरम) नहीं लाया जाता। Solver "कम से कम इतना" जानता है, "इतने से ज़्यादा नहीं" नहीं जानता।
- **Red solid पर काला label** (4.56) सफ़ेद से बेहतर measure हुआ — सही गणित है, पर ज़्यादातर design systems red button पर सफ़ेद text रखते हैं। ये ग़लती नहीं, पर user को चौंकाएगा; label polarity का फ़ैसला सिर्फ़ ratio से नहीं, convention से भी होता है (§5.6)।
- **Border step 8** हर जगह 3.10–3.44 — target 3.0 के ठीक ऊपर, margin पतला है पर repair +0.04 की वजह से सुरक्षित है।

### 2.2 HC modes के actuals

| Mode (blue seed, primary) | 11 on 1 | 12 on 1 | 8 on 1 | On-solid |
|---|---|---|---|---|
| light-HC | 8.48 | 16.28 | 4.76 | 5.55 |
| dark-HC | 13.98 | 18.77 | 4.60 | 4.69 |
| yellow light-HC | 8.38 | 16.27 | 4.74 | 5.13 |
| yellow dark-HC | 13.99 | 18.71 | 4.64 | 8.48 |

HC text target 7.0 है, actual 8.4–14.0 — फिर वही "ऊपर की कोई सीमा नहीं" वाली बात। Dark-HC में 12 का ratio 18.8 है, जो लगभग काला-सफ़ेद (21) के पास है; ये "high contrast" तो है, पर लंबे text के लिए थकाने वाला हो सकता है। HC माँगने वाले user के लिए ये फिर भी सही दिशा है — वहाँ नरमी नहीं, स्पष्टता चाहिए।

### 2.3 Adjacent step separation (ΔEOK, rendered hex पर)

Blue seed, primary family:

| Mode | 1→2 | 2→3 | 3→4 | 4→5 | 5→6 | 6→7 | 7→8 | 8→9 | 9→10 | 10→11 | 11→12 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| light | 0.020 | 0.026 | 0.027 | 0.029 | 0.040 | 0.055 | **0.163** | 0.148 | 0.035 | 0.110 | **0.157** |
| dark | 0.022 | 0.029 | 0.029 | 0.029 | 0.042 | 0.078 | **0.138** | 0.109 | 0.035 | **0.256** | 0.131 |
| light-HC | **0.014** | 0.021 | 0.024 | 0.027 | 0.068 | 0.111 | **0.189** | 0.105 | 0.034 | 0.128 | **0.181** |
| dark-HC | 0.020 | 0.036 | 0.032 | 0.030 | 0.062 | 0.101 | **0.211** | 0.093 | 0.032 | **0.284** | 0.106 |

Yellow light में 1→2 = 0.018, warning light में 0.018, neutral light में 0.019 — यानी **light mode में step 1 और 2 का फ़र्क़ एक JND (0.02) से कम है**। CSS Color 4 gamut mapping में JND = 0.02 ΔEOK माना गया है (https://www.w3.org/TR/css-color-4/)। मतलब: app-background और subtle-background आँख को लगभग एक लगेंगे — दो steps का काम एक step कर रहा है, और जहाँ फ़र्क़ चाहिए (7→8 border, 11→12 text) वहाँ jump 7–14 JND का है।

### 2.4 Cusp numbers (hue के हिसाब से gamut की चोटी)

| Hue | Cusp L | Cusp C | मतलब |
|---|---|---|---|
| blue 263° | 0.53 | 0.263 | गहरा peak |
| purple 293° | 0.53 | 0.293 | सबसे ज़्यादा chroma |
| red/danger 27° | 0.63 | 0.256 | बीच का peak |
| warning 80° | 0.82 | 0.171 | हल्का peak, कम chroma |
| yellow 86° | 0.85 | 0.173 | हल्का peak |
| success 150° | 0.87 | 0.241 | सबसे हल्का peak, फिर भी तेज़ chroma |
| info 217° | 0.81 | 0.146 | हल्का, फीका peak (cyan तरफ़ gamut सँकरा) |
| neutral 248° | 0.67 | 0.181 | (neutral पर लागू नहीं, chroma absolute है) |

यही cusp-geometry साबित करती है कि एक ही L/C curve सब hues पर copy करना भौतिक रूप से ग़लत है — solver का per-hue cusp scan सही फ़ैसला है।

### 2.5 Energy, seed-lightness, neutral — measure

- **Energy:** blue seed पर energy 0.4 → solid C 0.082; 1.0 → 0.204; 1.5 → 0.253 (gamut cap 0.263×0.98 ≈ 0.258 के पास रुक गया)। यानी energy ऊपर की तरफ़ जल्दी saturate होता है; 1.5 पर भी solid लगभग cusp पर है। Neutral chroma energy 1.2 पर रुक जाता है (cap), solid neutral C अधिकतम 0.021।
- **Seed lightness:** गहरा नीला seed `#1E3A8A` (L 0.379) → solid L 0.484; `#2563EB` (0.546) → 0.536; हल्का `#93C5FD` (0.809) → 0.622 (ऊपरी bound); बहुत हल्का `#DBEAFE` (0.932, C 0.032) → solid L 0.624, C सिर्फ़ 0.036 — यानी हल्का-फीका seed एक धूसर-नीला solid देता है, brand का रंग लगभग खो जाता है। ये bound की मजबूरी है (ladder + on-solid), पर user को बताया नहीं जाता कि seed का हल्कापन solid में नहीं बचेगा।
- **Neutral tint:** cool neutral steps का C 0.005 (step 1) से 0.018 (step 9) तक; warm भी उतना ही; brand neutral C 0.005–0.025। ये सीमाएँ समझदारी भरी हैं (§5.10)।
- **Focus उम्मीदवार:** yellow seed पर primary-8 on neutral-1 = 3.24 (light) / 3.11 (dark); primary-9 = 3.50 / 8.60; primary-11 = 5.83 / 10.99। यानी आज का step 8 focus ring के काम आ सकता है — पर contract न होने से guarantee नहीं है (§6.5)।


---

## 3. Phase 5 — बड़े systems का compare (evidence के साथ)

हर system के लिए: steps कितने, generation कैसे, guarantee किस pair पर, और हम क्या सीखें / क्या न लें।

### 3.1 Radix Colors — हमारा सबसे क़रीबी रिश्तेदार

- **12 steps, हर step का documented काम:** 1–2 background, 3–5 component (normal/hover/active), 6–8 border, 9–10 solid, 11–12 text। Official table: https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale
- बारीक़ फ़र्क़ ध्यान दो: Radix में **step 7 = UI element border + focus rings** और **step 8 = hovered border** है। हमारे यहाँ 7 = "border", 8 = "strong-border" है और focus का काम किसी step को दिया ही नहीं गया। Radix का step 8 focus के लिए भी इस्तेमाल होता है (aliasing doc: "Step 8 is designed for hovered component borders, but it also works well for focus rings" — https://www.radix-ui.com/colors/docs/overview/aliasing)।
- **Step 9 सबसे pure (highest chroma) step है** — हमारे bell में step 10 का fraction (1.0) step 9 (0.95) से ज़्यादा है, यानी हमारा "hover" solid असल में rest solid से ज़्यादा saturated है। Radix के हिसाब से ये उल्टा है (§5.5)।
- **Contrast guarantee APCA-based है:** "Contrast targets are based on the modern APCA contrast algorithm" और text colors के लिए target pass की guarantee (https://www.radix-ui.com/colors)। Themes doc में text के लिए कम से कम Lc 60 का ज़िक्र है (https://www.radix-ui.com/themes/docs/components/heading)। यानी Radix की guarantee WCAG ratio में नहीं, APCA Lc में है — legal audit में ये सीधे काम नहीं आती (§6.3)।
- Light/dark/alpha/P3 variants hand-tuned हैं; generation algorithm public नहीं है — values हाथ से बनाए गए हैं, seed से solve नहीं होते।
- **सीख:** step-job table और "हर step का एक काम" — हमने लिया, सही लिया। **न लें:** APCA-only guarantee; हम WCAG gate रखेंगे।

### 3.2 Tailwind CSS v4 — utility palette, guarantee नहीं

- **11 steps (50–950)**, 50 सबसे हल्का, 950 सबसे गहरा; v4 में सारे values OKLCH में redefine हुए (जैसे blue-500 = `oklch(62.3% 0.214 259.815)`)। Official docs का सार secondary sources से confirm है; इस session में official page direct verify नहीं हुआ — **UNKNOWN-primary** (पिछली spec में भी यही स्थिति थी)।
- Step का कोई documented काम नहीं — 500 "anchor" जैसा है, पर कौन-सा step text है, कौन-सा border, ये user तय करता है। Pair contrast guarantee documented नहीं।
- Dark palette auto नहीं बनता; `dark:` variant से user खुद दूसरा step चुनता है।
- **सीख:** naming (50–950) और OKLCH authoring की लोकप्रियता — adapter के लिए ज़रूरी। **न लें:** बिना role/guarantee वाली scale को engine का core बनाना। Tailwind की ताक़त utility है, science नहीं।

### 3.3 Material 3 (Google) — tonal palette + role pair

- Seed → HCT (Hue/Chroma/Tone, Tone = CIE L*) → 5 tonal palettes (+error), tones 0–100, key tones 0,10,…,90,95,99,100 (13 stops)।
- Role mapping mode के हिसाब से बदलती है: light में primary = tone 40, on-primary = 100; dark में primary = 80, on-primary = 20। Surface light में ~98, dark में ~6।
- **Tone difference से contrast का अंदाज़ा:** ~40 tone फ़र्क़ ≈ 3:1, ~50 ≈ 4.5:1 — ये Material की science post का नियम है (https://m3.material.io/blog/science-of-color-design), और system की व्याख्या https://m3.material.io/styles/color/system/how-the-system-works पर है। ध्यान: ये अंदाज़ा है, exact ratio नहीं — सबसे कमज़ोर जोड़ी (tone 50 on 100) असल में ~4.48:1 आती है, यानी नियम किनारे पर fail हो सकता है। हमारा validator exact ratio measure करता है — ये हम आगे हैं।
- हर fill role के साथ `on-` role जोड़ी में आता है — pair सोच की सबसे मज़बूत मिसाल।
- Medium/high contrast scheme variants भी हैं (Android contrast setting)।
- **सीख:** on- pair, dark में tone-swap (invert नहीं), contrast levels। **न लें:** HCT को core बनाना (हम OKLCH पर हैं; Material adapter mapping-only रहेगा, "not HCT" label के साथ)।

### 3.4 Ant Design — 10 steps, HSV algorithm, seed exact

- **10 steps, step 6 = main color (seed exact रहता है)**, 5 हल्के + 4 गहरे। Generation HSV/HSB में hue-rotation + saturation/brightness stepping से होता है (`hueStep=2`, `saturationStep=0.16` आदि constants code में हैं)।
- HSV perceptual नहीं है: एक ही V पर yellow और blue की असली lightness बहुत अलग होती है, इसलिए steps दिखने में बराबर नहीं होते और pair guarantee कमज़ोर रहती है — ख़ासकर bright yellow seed पर step 6 का AA दावा टूटता है (secondary analysis)।
- Dark theme अलग mixing table से बनता है (background के साथ mix), re-author नहीं।
- Official primary doc इस session में verify नहीं हुआ — **UNKNOWN-primary**, दावे code/secondary तक सीमित।
- **सीख:** "seed exact रहेगा" user की भावना समझो — हमारा solid seed से 45% खींचा जाता है, exact नहीं रहता; ये फ़र्क़ user को साफ़ बताना चाहिए। **न लें:** HSV generation।

### 3.5 Adobe Leonardo — contrast ही input है

- Background + target ratios (जैसे [3, 4.5, 7]) input हैं; colors उन ratios पर solve होते हैं। Interpolation space चुन सकते हो (LCH, OKLCH, CAM02…)। Official repo/skill doc: https://github.com/adobe/leonardo/blob/main/skills/leonardo-colors/SKILL.md
- Theme lightness (0–100) से light/dark बनता है; contrast multiplier से सारे ratios एक साथ बढ़ते-घटते हैं — ये हमारे HC mode का दूसरा रास्ता है (ratio scale करना बनाम अलग ladder)।
- `formula: 'wcag2' | 'wcag3'` option है — यानी Leonardo APCA को भी एक formula विकल्प के रूप में देता है, default WCAG2 है।
- कमज़ोरी: एक background के against solve होता है; पूरी pair graph (text on tint, label on solid, border on surface) एक साथ solve/guarantee करना user के ऊपर है। Roles/modes/adapters नहीं हैं।
- **सीख:** "audit बाद में" की जगह "contrast पहले" — हमारा solver इसी सोच का है, पर pair graph के साथ। ये हमारी असली बढ़त है।

### 3.6 IBM Carbon — layering model

- Palette steps (10–100, दस values प्रति family) + semantic tokens; **4 themes**: White, Gray 10 (light), Gray 90, Gray 100 (dark)। Token वही, theme बदलते ही value बदलती है (https://www.carbondesignsystem.com/building-blocks/foundations/color/guidelines)।
- **Layering:** surface के ऊपर surface के लिए `$layer-01/02/03` tokens; light में White↔Gray10 alternate, dark में हर layer एक step हल्का। हमारे steps 1–5 यही काम करते हैं पर layer का नाम नहीं देते — component को नहीं पता वो कितनी गहराई पर है।
- Interaction states के लिए नियम: गहरे values पर hover हल्का, हल्के values पर hover गहरा — यानी hover direction lightness पर निर्भर है, fixed ± नहीं। हमारा solid-hover fixed ±0.032 है (§5.6)।
- **सीख:** layer tokens का नाम/सोच, hover direction का नियम।

### 3.7 Atlassian — token grammar सबसे साफ़

- Token grammar: `color.[property].[role].[emphasis].[state]` — property (background/text/border/icon), role (brand/neutral/success/warning/danger/information/discovery/accent/inverse), emphasis (subtlest → boldest), state (hovered/pressed/selected/focused/disabled)। Official: https://atlassian.design/foundations/color
- Emphasis का मतलब है default surface के against contrast की मात्रा — यानी नाम ही contrast बता देता है।
- **Bold warning (yellow) के लिए अलग `warning.inverse` tokens** हैं जो WCAG AA पास करते हैं — yellow पर सफ़ेद text की समस्या को system ने नाम देकर सुलझाया है। हमारा on-solid यही करता है, पर नाम/contract में "warning label काला होगा" जैसी स्पष्टता नहीं है।
- Contrast नियम साफ़ लिखा है: essential UI + बड़े text पर 3:1, छोटे text पर 4.5:1, WCAG AA (उसी page पर)।
- Chart tokens अलग हैं, categorical sequence fixed, 5–6 से ज़्यादा chart colors मना (https://atlassian.design/foundations/color/data-visualization-color)।
- **सीख:** grammar, emphasis = contrast, yellow-inverse का नामकरण।

### 3.8 Shopify Polaris — private palette, public alias

- Private palette: **10 shades प्रति hue**, हर shade पड़ोसी से "meaningfully different" होना चाहिए — ये adjacent-separation का documented नियम है, जो हमारे पास नहीं है (§2.3 की समस्या का सीधा जवाब)।
- Palette tokens direct use मना; alias tokens (`--p-color-[element]-[role]-[variant]-[state]`) ही public API हैं। Source v11 archive है: https://github.com/shopify/polaris-react-archive/blob/HEAD/polaris.shopify.com/content/previous-releases/version-11-color.mdx — current version **UNKNOWN** (Polaris web components की तरफ़ जा चुका है, secondary जानकारी)।
- **सीख:** "हर shade पड़ोसी से अर्थपूर्ण रूप से अलग" — इसे हम ΔEOK ≥ 0.02 warning के रूप में लागू कर सकते हैं।

### 3.9 Microsoft Fluent 2 — तीन परतें, HC अलग theme

- Global ramp → alias tokens → component tokens; components सिर्फ़ alias खाते हैं। Official: https://fluent2.microsoft.design/color-tokens
- Light/dark के साथ **high-contrast theme अलग से** है (Teams HC theme), और HC में brand color हट भी सकता है — यानी HC सिर्फ़ "और contrast" नहीं, अलग फ़ैसला है। Forced-colors में system colors (`ButtonText`, `Highlight`) का इस्तेमाल documented है।
- Neutral foreground के स्तर: Foreground1 (primary text), 2 (secondary), 3 (tertiary/placeholder) — placeholder को नाम मिला है, हमारे यहाँ नहीं।
- **सीख:** HC को अलग theme मानना, placeholder का नाम, forced-colors व्यवहार।

### 3.10 Adobe Spectrum — contrast-indexed scale

- Palette **100–1600 (16 steps)**, gray 25–1000; semantic alias ऊपर; light/dark/wireframe sets। Leonardo से generate होते हैं, हर index का **target contrast ratio** होता है — इसलिए blue-900 और yellow-900 background के against लगभग एक जैसा ratio देते हैं (~4.8:1 on white, secondary measure)। Official theme/tokens: https://opensource.adobe.com/spectrum-web-components/tools/theme
- Text/icon tokens background layers पर WCAG minimum पूरा करते हैं; solid पर text के लिए yellow/orange जैसे hues पर काला text नियम है।
- 16 steps pro tools (Photoshop जैसे dense UI) के लिए हैं; आम product UI के लिए ज़्यादा हैं — चुनने की ग़लती बढ़ती है।
- **सीख:** index = contrast target वाली सोच हमारे text steps पर लागू हो सकती है (step 11 का मतलब ही "≥4.5 on step 1–2" हो — असल में हम यही करते हैं, बस dark में overshoot है)।

### 3.11 GitHub Primer — modes की list में सबसे आगे

- Base scales (neutral 0–13) → functional tokens (`fgColor/bgColor/borderColor`) → component tokens; base direct use मना।
- **9 themes:** light, dark, dark-dimmed, light/dark high-contrast, light/dark colorblind, light/dark tritanopia। Official color guidance: https://primer.style/accessibility/design-guidance/color-considerations/ और usage https://primer.style/product/getting-started/foundations/color-usage/
- ईमानदार नियम: default Day/Night themes को WCAG AA पूरा करना ही होगा; sub-themes (जैसे dimmed, जो जान-बूझकर कम contrast है) को नहीं — WCAG technique G174 के आधार पर। APCA को "proposal, not normative" साफ़ लिखा है, WCAG 3 "work in progress, कोई date नहीं"।
- **सीख:** CVD themes first-class रखना, dimmed जैसा "कम contrast भी एक user choice है" वाला नज़रिया, और sub-theme guarantee की ईमानदार सीमा। हमारे 4 modes इस list के सामने छोटे हैं — पर हर mode की कीमत solver+contracts+adapters हर जगह है।

### 3.12 Open Color, Bootstrap, Apple HIG — छोटे पर काम के

- **Open Color:** 13 hues × 10 shades (0–9), hand-tuned, कोई math/contrast guarantee/role नहीं। सबक़: सिर्फ़ सुंदर grid काफ़ी नहीं — guarantee के बिना हर team अपनी ग़लती दोहराती है। (Official site इस session में direct verify नहीं; secondary sources से structure confirm — UNKNOWN-primary।)
- **Bootstrap 5.3:** theme colors + `*-bg-subtle / *-border-subtle / *-text-emphasis` variables, `data-bs-theme="dark"` से color modes; theme color खुद दोनों modes में वही रहता है, subtle/emphasis variants बदलते हैं। `text-bg-*` utilities black/white label खुद चुनती हैं। सबक़: "subtle bg + emphasis text" जोड़ी का नामकरण आम जनता तक पहुँचा है; हमारा step 3 + step 11/12 वही जोड़ी है, बस नाम number है।
- **Apple HIG:** semantic system colors light/dark/**increased-contrast** तीनों appearances में adapt होते हैं; custom color के लिए तीनों variants देने का नियम; contrast कम से कम 4.5:1, छोटे text पर 7:1 की कोशिश (https://developer.apple.com/design/human-interface-guidelines/dark-mode)। Dark में base/elevated दो background sets — layering फिर से। सबक़: increased-contrast को dark से अलग अक्ष (axis) मानना — हमारा 2×2 (light/dark × normal/HC) ठीक यही है, सही फ़ैसला।

### 3.13 Compare का सार — step count का सबूत

| System | Steps | Role बँधे हैं? | Pair guarantee | Generation |
|---|---|---|---|---|
| Radix | 12 | हाँ, हर step का काम | APCA Lc target (text) | Hand-tuned |
| Tailwind v4 | 11 (50–950) | नहीं | नहीं | Hand-tuned OKLCH |
| Material 3 | 13 key tones (0–100) | Role tone से बँधा | Tone-difference अंदाज़ा + on- pair | HCT solve |
| Ant | 10 | आधा (step 6 = main) | कमज़ोर | HSV algorithm |
| Leonardo | User के ratios जितने | नहीं | Ratio ही input | Contrast solve |
| Carbon | 10 (10–100) + layer tokens | Token role से | Theme token pairs | Hand-tuned + remap |
| Atlassian | Palette + grammar | Grammar से | AA नियम documented | Hand-tuned |
| Polaris | 10 private | Alias से | Token pairs | Hand-tuned |
| Fluent 2 | Global ramp + alias | Alias से | Alias pairs + HC theme | Hand-tuned |
| Spectrum | 16 (100–1600) | Alias से | Index = ratio target | Leonardo solve |
| Primer | Base 0–13 + functional | Functional से | AA default themes | Hand-tuned, 9 themes |
| Open Color | 10 (0–9) | नहीं | नहीं | Hand-tuned |
| Bootstrap | Theme + subtle/emphasis | नाम से | `text-bg-*` label चुनता है | Sass tint/shade |
| **हम (CSE)** | **12** | **हाँ (Radix jobs)** | **WCAG pair graph, 416 pairs** | **OKLCH cusp + repair solve** |

निष्कर्ष: step count में कोई जादू नहीं है — 10 से 16 तक सब चल रहे हैं। फ़र्क़ तीन चीज़ों से पड़ता है: (1) step का काम बँधा है या नहीं, (2) guarantee pair पर है या नहीं, (3) dark/HC re-author होता है या invert। इन तीनों पर हम सही तरफ़ हैं। 12 इसलिए रखो क्योंकि हमारे jobs (2 bg + 3 component + 3 border + 2 solid + 2 text = 12) गिने हुए हैं; 10 पर border/text jobs घुटेंगे (Ant/Polaris को alias परत से भरपाई करनी पड़ती है), 16 पर चुनाव की ग़लती बढ़ेगी (Spectrum pro-tool है)।


---

## 4. Phase 5 — ramp के हर फ़ैसले की जाँच (correct / partially / wrong)

### 4.1 Step count 12 — **CORRECT, रखो**

ऊपर §3.13 का सबूत। Migration cost बदलने पर बहुत ज़्यादा होगा (हर adapter, हर contract, studio UI, docs) और फ़ायदा शून्य के पास। 12-step role scale ही हमारी पहचान है।

### 4.2 Step-role mapping — **PARTIALLY**

- सही: 1–2 bg, 3–5 component, 6–8 border, 9–10 solid, 11–12 text — Radix jobs से मेल।
- ग़लत/अधूरा: (क) **focus ring का job किसी step को नहीं मिला** — Radix step 7/8 को ये काम देता है। (ख) **placeholder का job नहीं** — Fluent Foreground3 और Radix aliasing (step 9 placeholder के लिए भी) दोनों इसे नाम देते हैं। (ग) step 7 का नाम सिर्फ़ "border" है जबकि असली काम "interactive border" है और 6 "non-interactive subtle border" — नाम में ये फ़र्क़ आना चाहिए ताकि user ग़लत step न चुने।
- फ़ैसला: roles वही रखो, पर step 8 को **"strong-border / focus"** घोषित करो और उसका contract focus के नाम से भी जोड़ो (§6.4)। Placeholder के लिए neutral-11 को ही घोषित token मानो (वो 4.5 पास करता है) — नया step मत बनाओ।

### 4.3 Lightness ladder का आकार — **WRONG (आकार), सही (monotonic)**

- Monotonic होना सही है और property test से बँधा है।
- आकार ग़लत है: §2.3 के numbers — किनारों पर steps एक जैसे (ΔEOK 0.013–0.020 < JND), बीच में चट्टान (0.13–0.28)। वजह: ladder के L अंतर बराबर नहीं हैं (light में 0.018, 0.024, 0.026, 0.027, 0.037, 0.053, 0.085…) और bell का chroma jump (step 7 पर 0.34 → step 8 पर 0.48 → step 9 पर 0.95) उसी जगह पड़ता है जहाँ L का jump भी बड़ा है — दोनों मिलकर चट्टान बनाते हैं।
- Polaris का नियम याद करो: हर shade पड़ोसी से अर्थपूर्ण रूप से अलग हो। हमारा step 1–2 इस नियम पर fail है, ख़ासकर HC में (0.014) जहाँ फ़र्क़ सबसे ज़्यादा चाहिए था।
- एक और बात: light ladder step 1 = L 0.99 लगभग सफ़ेद है। Carbon White theme (#ffffff) और Gray 10 (#f4f4f4) दो अलग light themes रखता है क्योंकि "सफ़ेद पर सफ़ेद card" की समस्या असली है। हमारा step 1 tinted near-white है — card (step 2/neutral-2) से फ़र्क़ ΔEOK ~0.02 से कम है, यानी elevation सिर्फ़ shadow/border से दिखेगा। ये जान-बूझकर का फ़ैसला हो सकता है, पर घोषित नहीं है।

### 4.4 Chroma bell का आकार — **PARTIALLY**

- सही: bell cusp से normalized है, हर step पर असली gamut cap लगता है — इसलिए realized curve हर hue पर अलग बनती है (yellow का chroma हल्के L पर, blue का गहरे L पर)। ये भौतिक रूप से सही है (§2.4)।
- ग़लत: (क) **step 10 का fraction 1.0, step 9 का 0.95** — hover rest से ज़्यादा saturated है। Radix में step 9 सबसे pure है। Hover पर chroma बढ़ना "चमकना" लग सकता है, पर solid की पहचान step 9 है; hover को L से अलग करो, chroma से नहीं। (ख) step 8→9 का jump 0.48→0.95 लगभग दोगुना है — border से solid तक कोई बीच का रंग नहीं; accent border या chart mark के लिए step 8 बहुत फीका और 9 बहुत तेज़ पड़ता है। (ग) text steps का chroma: light में step 11 C ≈ 0.08–0.12 (purple 0.123) — रंगीन text इतना saturated हो तो Helmholtz–Kohlrausch effect से वो ratio से ज़्यादा "चिल्लाता" है; लंबे text के लिए chroma cap चाहिए (जैसे C ≤ 0.08 light text पर)। Dark में step 11 C ≈ 0.07–0.10 भी ज़्यादा है जब ratio पहले से 11 है।

### 4.5 Solid step का चुनाव — **PARTIALLY**

- सही: cusp की तरफ़ जाना, bounds में बँधना, bright hues (yellow/warning/success) पर काला label — Atlassian warning-inverse और Spectrum के नियम से मेल।
- अधूरा: (क) light में solid L ऊपरी bound 0.62 है, इसलिए yellow (cusp 0.85) और success (cusp 0.87) का solid अपने cusp से बहुत नीचे दबा रहता है — warning solid `#AD7C0B` असल में amber-brown है, "पीला" नहीं। यही **warning olive/brown समस्या** है (§4.9)। (ख) border repair solid को खींच लेता है (D10) — solid कभी-कभी brand फ़ैसला नहीं, border की मजबूरी होता है। (ग) seed exact नहीं रहता (Ant से उल्टा) और ये user को बताया नहीं जाता।

### 4.6 Text step solving — **WRONG (dark), CORRECT (light)**

- Light: 11 ≈ 5.6–6.6, 12 ≈ 11.6–12.3 — hierarchy साफ़, margin ठीक।
- Dark: 11 ≈ 10.6–11.0, 12 ≈ 16 — दोनों AAA से ऊपर, hierarchy कमज़ोर, और सफ़ेद-सा text गहरे bg पर halation करता है, ख़ासकर astigmatism वाले users के लिए। Apple HIG dark में foreground brighter रखता है पर label के चार स्तर (primary/secondary/tertiary/quaternary) अलग-अलग रखता है — स्तर मिटाना ग़लती है।
- जड़: solver सिर्फ़ minimum जानता है, **target band** नहीं। Leonardo/Spectrum की सोच उल्टी है: ratio target है, उससे ज़्यादा भी ग़लती है क्योंकि hierarchy बिगड़ती है।
- फ़ैसला: text steps को band में solve करो — light 11: 5.0–6.5, 12: 10–13; dark 11: 6.0–8.0, 12: 12–15; HC में band ऊपर खिसके पर फिर भी band रहे (11: 7.5–9.5, 12: 14–17)। Numbers प्रस्ताव हैं, heuristic label के साथ; असली नियम "band होगा" है।

### 4.7 Border visibility — **PARTIALLY**

- Step 8 gate है (3.0/4.5) — सही और brief से आगे (D5)।
- लेकिन step 6 (subtle border) और 7 (border) का कोई contract नहीं — उनका ratio measure ही नहीं होता। Radix में 6 non-interactive के लिए है (वहाँ 3:1 ज़रूरी नहीं, क्योंकि वो जानकारी नहीं देता), 7 interactive के लिए है (वहाँ WCAG 1.4.11 लागू होता है अगर वही पहचान का साधन है)। हमारा step 7 अगर input की इकलौती सीमा है तो वो आज बिना guarantee के है।
- फ़ैसला: step 6 = advisory (warning-only, जैसे disabled), step 7 = या तो gate करो या साफ़ लिखो कि "interactive पहचान के लिए step 8 इस्तेमाल करो, 7 सिर्फ़ सजावट है"। बीच की स्थिति सबसे ख़तरनाक है।

### 4.8 Dark remap प्रति hue — **PARTIALLY, numbers के साथ**

Dark में solid L cusp की तरफ़ उठता है: blue 0.536→0.548 (थोड़ा), yellow 0.624→0.738 (बहुत), warning 0.620→0.720, red 0.601→0.605 (लगभग वही), green 0.616→0.678। ये सही दिशा है — हल्के-peak वाले hues dark में अपने असली रंग के पास जाते हैं, गहरे-peak वाले लगभग वही रहते हैं।

- कमी 1: dark surface L 0.128 से शुरू होता है — Carbon Gray 100 (#161616, L≈0.19 OKLCH के आस-पास) और Primer dark-dimmed दिखाते हैं कि बहुत गहरा bg हर किसी को पसंद नहीं; पर ये स्वाद का मामला है, ग़लती नहीं। HC dark 0.085 और गहरा है — HC के लिए ठीक।
- कमी 2: dark में chroma bell लगभग light जैसा ही है (0.92/0.98 solid पर), जबकि गहरे bg पर saturated रंग ज़्यादा चमकता है (Hunt/Helmholtz–Kohlrausch)। Material dark primary tone 80 पर chroma घटा हुआ होता है। हमारा dark solid C blue पर 0.198 (light 0.204) — लगभग वही। थोड़ा घटाना (×0.9) ज़्यादा आरामदायक होगा — heuristic, measure करके तय करो।
- कमी 3: dark text overshoot (§4.6) — dark remap की सबसे बड़ी ग़लती यही है।

### 4.9 Semantic chroma floor और warning olive — **PARTIALLY**

Warning क्यों olive/brown दिखता है, तीन वजहें एक साथ:

1. Anchor hue 80° OKLCH में amber-yellow है; इस hue पर cusp L 0.82 है, पर light solid bound 0.62 पर अटका है — cusp से 0.20 नीचे उतरते ही पीला भूरा हो जाता है (ये रंग-विज्ञान है: गहरा पीला = भूरा/olive ही दिखता है, कोई algorithm इसे "चमकीला पीला और गहरा" दोनों नहीं बना सकता)।
2. Budget 0.92 और bell 0.95 से C = 0.126 मिलता है, cusp C 0.171 का ~74% — chroma भी पूरा नहीं।
3. Text step 11 L 0.50, C 0.079, hex `#7B5E2A` — ये साफ़ भूरा है। Warning text भूरा होना ग़लत नहीं है (पढ़ने के लिए गहरा चाहिए), पर user "warning = पीला" सोचकर आता है।

असली सवाल: क्या warning solid को हल्का (L ~0.75–0.80, असली पीला, काला label) होने दिया जाए, ladder monotonicity तोड़कर? Radix का yellow/amber step 9 हल्का ही रहता है और काला text लेता है; Atlassian warning bold `#FBC828` (हल्का पीला) है; Bootstrap warning भी हल्का है। यानी बड़े systems ने ladder की शुद्धता से ज़्यादा hue की पहचान को चुना है। हमारा monotonic नियम सुंदर है पर warning/success/yellow-brand को brown बना देता है।

- फ़ैसला (प्रस्ताव): semantic और bright brand hues के लिए solid L bound hue-aware करो — जिन hues का cusp L ≥ 0.75 है, वहाँ light solid L 0.72 तक जाने दो, और step 8 border को solid से हल्का रहने की इजाज़त दो (monotonicity सिर्फ़ 1–8 और 11–12 के अंदर रखो, 8→9 पर छूट)। ये बड़ा फ़ैसला है, Founder का है; research की राय: **पहचान > शुद्धता**, क्योंकि warning का काम दिखना है।
- Chroma floor: semantic budget 0.92 fixed है — seed कितना भी फीका हो, success/warning/danger/info तेज़ रहते हैं। ये सही है (meaning फीका नहीं होना चाहिए), पर energy 0.4 पर semantic भी फीका हो जाता है (0.92 × 0.4) — वहाँ floor चाहिए: semantic effective budget कम से कम ~0.55 रहे, चाहे energy कम हो। आज ऐसा floor नहीं है — **PARTIALLY**।

### 4.10 Neutral tint limits — **CORRECT**

Cool 248° / warm 70° / brand seed-hue; base C 0.014 (brand 0.02), shape से step 1 पर ~0.005–0.007, solid पर 0.018–0.025। ये सीमाएँ ठीक हैं: tint महसूस होता है, रंग नहीं बनता। दो छोटी बातें: (क) warm 70° warning anchor 80° के पास है — warm neutral के साथ warning family का tint आपस में घुल सकता है, collision check neutral को नहीं देखता। (ख) brand neutral में seed hue कितना भी saturated हो, C cap 0.025 पर रुकता है — अच्छा है। Kelvin/CCT का दावा कहीं नहीं है — सही ईमानदारी (research-premium में note है)।

### 4.11 Energy / chroma budget — **PARTIALLY**

- सही: एक knob से पूरा system नरम/तेज़ होता है; gamut cap हमेशा सुरक्षा देता है; neutral पर अलग cap है।
- अधूरा: (क) ऊपर की तरफ़ जल्दी saturate (§2.5: energy 1.5 पर solid लगभग cusp पर) — knob का ऊपरी आधा हिस्सा लगभग बेकार है। (ख) semantic floor नहीं (§4.9)। (ग) text chroma भी energy से बढ़ता है — energy 1.5 पर text और चिल्लाएगा, जबकि text को सबसे पहले शांत रहना चाहिए। Text steps को energy से आंशिक रूप से अलग रखो (जैसे text पर energy का असर आधा)।

### 4.12 Seed lightness का असर — **PARTIALLY**

45% खिंचाव और bounds समझदारी है: गहरा seed गहरा solid, हल्का seed हल्का solid (§2.5)। पर हल्का-फीका seed (`#DBEAFE`) धूसर solid देता है और user को कोई चेतावनी नहीं मिलती। Ant का "seed exact" वादा इससे उल्टा है। फ़ैसला: solid जब seed से ΔEOK > ~0.10 दूर चला जाए तो diagnostic/warning दो — "आपका seed बहुत हल्का है, solid गहरा किया गया है ताकि label पढ़ा जा सके"। चुपचाप बदलना ही असली ग़लती है, बदलना नहीं।

### 4.13 Harmony offsets — **PARTIALLY (heuristic label के साथ ठीक)**

Analogous ±32, triadic 120/240 आदि geometry है, perception का law नहीं — पिछली docs में ये सही लिखा है। दो बातें: (क) complementary में accent +32 है, यानी secondary सामने (180) और accent पड़ोसी — ये असामान्य है पर बचाव योग्य है (accent को semantic से टकराने से बचाता है)। (ख) mono में secondary budget ×0.55, accent ×1.1 — एक ही hue में chroma से hierarchy बनाना ठीक सोच है। Collision check (ΔH 15° + ΔEOK 0.14) heuristic है, label ज़रूरी है।

### 4.14 Increased-contrast generation — **PARTIALLY**

- सही: अलग ladder + ऊँचे targets (7.0/4.5) + validator gate — Apple के increased-contrast axis और Primer HC themes से मेल।
- अधूरा: (क) on-solid HC में भी 4.5 (D3) — घोषित सीमा है, पर studio में "AAA" शब्द आए तो ग़लत होगा। (ख) HC ladder में step 1–2 का फ़र्क़ सबसे कम (0.014) है — HC user को surface फ़र्क़ सबसे ज़्यादा चाहिए। (ग) Fluent की तरह HC में brand chroma घटाने/हटाने का विकल्प नहीं है। (घ) `prefers-contrast: more` से HC mode auto चुनना studio का काम है, engine का नहीं — पर adapter CSS में media query mapping होनी चाहिए (§6.6)।


---

## 5. Phase 5 verdict — recommended curve numbers + migration cost

### 5.1 फ़ैसला

**12-step role scale रखो।** बदलो ये चार चीज़ें: (1) ladder के किनारे फैलाओ ताकि adjacent ΔEOK ≥ ~0.02 हो, (2) bell का 8→9 jump नरम करो और step 9 को सबसे pure बनाओ, (3) text steps को target band में solve करो (ख़ासकर dark), (4) bright hues के solid को हल्का रहने की छूट दो (Founder फ़ैसला)।

### 5.2 Recommended ladders (प्रस्ताव, heuristic — measure करके पक्का करो)

ये numbers आज के ladder से छोटे बदलाव हैं, scratch से नए नहीं — ताकि migration सस्ता रहे। Solid (9/10) पहले की तरह cusp/seed से आएगा, ladder में नहीं है।

| Mode | Steps 1–8, 11, 12 (L) | वजह |
|---|---|---|
| light | `[0.99, 0.965, 0.938, 0.91, 0.88, 0.838, 0.778, 0.685, –, –, band, 0.315]` | 1→2 का फ़ासला 0.018→0.025, 7→8 का 0.085→0.093 पर bell नरम होने से ΔEOK jump घटेगा; 12 थोड़ा गहरा |
| light-HC | `[0.995, 0.975, 0.95, 0.922, 0.89, 0.83, 0.735, 0.60, –, –, band, 0.23]` | HC में surface फ़र्क़ बढ़ाया (1→2: 0.013→0.020) |
| dark | `[0.135, 0.16, 0.19, 0.22, 0.252, 0.298, 0.372, 0.468, –, –, band, 0.905]` | bg थोड़ा उठाया, 12 को 0.925→0.905 (halation कम), 11 band से आएगा |
| dark-HC | `[0.09, 0.115, 0.15, 0.182, 0.215, 0.272, 0.365, 0.50, –, –, band, 0.955]` | HC गहराई रखी, किनारे फैलाए |

Text band (solver target, सिर्फ़ minimum नहीं):

| Mode | Step 11 band (on step 1) | Step 12 band (on step 1) |
|---|---|---|
| light | 5.0–6.5 | 10.5–13 |
| dark | 6.0–8.5 | 12–15 |
| light-HC | 7.5–9.5 | 14–17 |
| dark-HC | 8.5–11 | 15–18 |

Band का मतलब: repair दोनों दिशाओं में चले — fail हो तो मज़बूत करो, band से ऊपर हो तो नरम करो (पर कभी threshold + margin से नीचे नहीं)।

### 5.3 Recommended bell (प्रस्ताव)

| Bell | Steps 1–12 |
|---|---|
| BELL_LIGHT v2 | `[0.04, 0.06, 0.10, 0.14, 0.18, 0.25, 0.37, 0.55, 0.97, 0.94, 0.42, 0.30]` |
| BELL_DARK v2 | `[0.08, 0.10, 0.14, 0.18, 0.22, 0.29, 0.39, 0.54, 0.94, 0.91, 0.36, 0.26]` |

बदलाव: step 9 सबसे pure (0.97/0.94), step 10 उससे थोड़ा कम; step 8 उठाया (0.48→0.55) ताकि 8→9 jump घटे; text chroma घटाया (0.50→0.42, 0.36→0.30) ताकि रंगीन text शांत रहे। साथ में absolute cap: light text C ≤ 0.09, dark text C ≤ 0.08 (heuristic)।

### 5.4 Migration cost

| बदलाव | Cost | जोखिम |
|---|---|---|
| Ladder numbers | छोटा — एक table, snapshot tests update | हर adapter के values बदलेंगे; diff report से user को दिखाना होगा |
| Bell numbers | छोटा — एक table | Solid hex हल्का बदलेगा; brand पहचान पर असर छोटा |
| Text band solving | Medium — repair function में ऊपरी सीमा, property tests | Dark text दिखने में बदलेगा (यही मक़सद है); 1,000-seed property run फिर से |
| Bright-hue solid छूट | Medium-बड़ा — monotonicity नियम बदलेगा, tests, docs | Ladder की शुद्धता जाएगी; warning असली पीला होगा |
| Focus + placeholder + own-3 contracts | छोटा — validator में ~10 contracts | कुछ seeds पर नए fail आ सकते हैं, solver repair बढ़ाना होगा |
| Step 7 border फ़ैसला | छोटा — contract या doc | — |

कुल: एक focused round, कोई breaking API change नहीं (token नाम वही)। सबसे महँगा हिस्सा code नहीं, **snapshot/diff की ईमानदारी** है — values बदलेंगे तो changelog में ΔEOK के साथ बताना होगा।

---

**Checklist (Section 6):** [x] 12+ systems compare [x] 12-step verdict [x] exact ladder/bell/band numbers (heuristic label सहित)

---

## 7. Contrast contracts — guarantee / advisory / warning

## 6. Phase 6 — Contrast contracts

### 6.1 WCAG 2.2 के exact thresholds (gate)

WCAG 2.2 W3C Recommendation है (2023-10-05), contrast criteria 2.1 से unchanged हैं (https://www.w3.org/TR/WCAG22/)।

| Criterion | Level | Requirement |
|---|---|---|
| 1.4.3 Contrast (Minimum) | AA | Normal text **4.5:1**; large text (≥18pt, या ≥14pt bold ≈ 24px / 18.66px bold) **3:1** |
| 1.4.6 Contrast (Enhanced) | AAA | Normal **7:1**; large **4.5:1** |
| 1.4.11 Non-text Contrast | AA | UI component की पहचान/state और essential graphics: adjacent colors के against **3:1** (https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) |
| 1.4.1 Use of Color | A | रंग अकेला signal कभी नहीं |
| 2.4.7 Focus Visible | AA | Keyboard focus indicator दिखना चाहिए; उसकी contrast 1.4.11 से 3:1 |
| 2.4.13 Focus Appearance | AAA | Indicator कम से कम 2 CSS px perimeter जितना बड़ा, focused/unfocused states में 3:1 |

पक्के नियम:

- **Rounding नहीं होता:** 4.499:1 fail है, 2.999:1 fail है। दोनों Understanding docs ये साफ़ कहते हैं। हमारा +0.04 margin इसी लिए सही है।
- **Exemptions का exact scope:** inactive UI component का text, pure decoration, logotype — इन पर contrast requirement नहीं (1.4.3)। Inactive components 1.4.11 से भी exempt हैं।
- **Placeholder exempt नहीं है:** Understanding 1.4.3 साफ़ कहता है criterion placeholder text पर भी लागू होता है (https://w3c.github.io/wcag/understanding/contrast-minimum.html)। Hover/focus/visited states के text पर भी हर state अलग से पास होना चाहिए।
- Ratio symmetric है (fg/bg उल्टा करने से वही) — यही इसकी कमज़ोरी भी है, polarity नहीं देखता (§6.3)।

### 6.2 हर use case का नियम

| Use case | नियम | Engine का contract होना चाहिए? |
|---|---|---|
| Normal text | 4.5 AA / 7 AAA | हाँ — gate (है) |
| Large text (24px / 18.66px bold+) | 3 AA / 4.5 AAA | हाँ — kind मौजूद है, पर कोई contract large-text को normal mode में इस्तेमाल नहीं करता; heading token आए तो चाहिए |
| UI component boundary/state | 3:1 adjacent (1.4.11) | हाँ — step 8 gate है; step 7 अधूरा (§4.7) |
| Focus indicator | दिखे (2.4.7) + 3:1 adjacent (1.4.11); AAA पर आकार भी (2.4.13) | **हाँ — आज नहीं है, सबसे बड़ा छेद** |
| Disabled / inactive | Exempt; legibility warning ठीक है | हाँ — warn-only (है, सही) |
| Placeholder | 4.5 (exempt नहीं) | **हाँ — आज नहीं है** |
| Meaningful icon | 3:1 adjacent (graphical object) | हाँ — icon token = step 11 या solid, उसी का contract काफी है, पर नाम से घोषित करो |
| Chart marks | Background के against 3:1; marks का आपस में 3:1 ज़रूरी नहीं, पहचान label/pattern से (Atlassian भी यही कहता है) | हाँ — categorical pack के साथ; आज categorical palette है पर उसका pair contract validator में नहीं |
| Gradient text | हर बिंदु पर ratio — सबसे कमज़ोर बिंदु गिना जाएगा; व्यवहार में gradient के दोनों सिरे और बीच जाँचो | Advisory — engine gradient नहीं बनाता; doc में नियम लिखो, gate मत बनाओ |
| Text on image | Image के उस हिस्से का असली bg measure करो; scrim/overlay से guarantee बनाओ; incidental text in picture exempt है पर जान-बूझकर रखा text नहीं | Advisory — scrim token आए तो उसका composite contract बने |
| Alpha text | Alpha अकेला रंग नहीं; composited color पर ratio measure करो | हाँ — जब alpha tokens आएँ; आज pins में alpha रह सकता है पर validator hex पर measure करता है, composite नहीं — **छेद** |
| Link in paragraph | Underline, या surrounding text से 3:1 + hover/focus पर underline (1.4.1 की technique) | Advisory/doc — engine link token दे तो contract बने |
| Error state | रंग + icon + text (1.4.1); border 3:1 | हाँ — danger step 8 gate है, icon/label doc नियम है |

### 6.3 APCA — thresholds, status, license

APCA (Advanced Perceptual Contrast Algorithm, Myndex) Lc (lightness contrast) देता है — signed, polarity-aware, font size/weight के साथ guidance। Bronze simple-mode thresholds (official: https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell.html और https://apcacontrast.com/):

| Lc | Use case | सबसे छोटा font (reference) |
|---|---|---|
| 90 | Body text preferred | 14px/400 या 18px/300 |
| 75 | Body text minimum | 18px/400, 16px/500, 14px/700 |
| 60 | Content text (non-body) minimum | 24px/400, 16px/700 |
| 45 | Large/heavy text, headlines; fine-detail icons | 36px/400, 24px/700 |
| 30 | Absolute minimum — spot text, placeholder, disabled, solid icons | — |
| 15 | Non-text discernible (dividers आदि), semantic non-text नहीं | ≥15px |

AAA-जैसा स्तर चाहिए तो Lc में +15 जोड़ने की guidance है।

**Status — ईमानदारी से:**

- APCA WCAG 2.2 का हिस्सा नहीं है। WCAG 3 Working Draft है, contrast algorithm **"yet to be determined"** है, draft में APCA का नाम नहीं है; APCA exploratory content 2023 में draft से हटाया गया था। Primer भी यही कहता है: APCA proposal है, normative नहीं; WCAG 3 work in progress है, date नहीं (https://primer.style/accessibility/design-guidance/color-considerations/)।
- **License:** reference implementation public beta, non-commercial/testing सीमाओं और trademark/compliance naming नियमों के साथ है; medical/safety/aerospace जैसे uses बिना written license मना हैं (https://git.apcacontrast.com/documentation/minimum_compliance.html)। W3C के लिए cooperative agreement और बाकियों के लिए AGPL जैसी शर्तों की चर्चा secondary sources में है — exact current license text इस session में primary से पूरा verify नहीं हुआ, इसलिए **UNKNOWN-license-detail**।
- **Contract:** APCA आए तो अलग optional advisory package में, license note के साथ। कोई gate, score या "WCAG 3 compliant" दावा APCA पर कभी नहीं। Radix की APCA guarantee (§3.1) उनकी पसंद है; legal audit WCAG ratio माँगता है, इसलिए हमारा gate WCAG ही रहेगा। APCA का असली फ़ायदा second opinion है: जहाँ WCAG पास हो पर text पतला लगे (ख़ासकर dark bg पर हल्का gray), वहाँ Lc चेतावनी देता है।

### 6.4 Declared pair graph — guarantee / advisory / warning-only

हमारे contracts की जाँच, हर एक के साथ वजह:

| Pair | आज की स्थिति | होनी चाहिए | वजह |
|---|---|---|---|
| family.11 on family.1, 2 | Gate 4.5 / HC 7.0 | **Guarantee (gate)** ✓ | Low-contrast text का यही काम है; Radix भी 11 को bg steps पर guarantee करता है |
| family.11 on family.3 (अपनी tint) | **Contract नहीं** (measure में 4.98–5.80 light, पास होता है) | **Guarantee (gate)** | Soft tint surface पर उसी family का text सबसे आम इस्तेमाल है (alert, badge, selected row)। आज पास होना संयोग है, guarantee नहीं — energy/bell बदलते ही टूट सकता है |
| family.12 on family.1–5 | Gate 4.5 / HC 7.0 | **Guarantee (gate)** ✓ | High-contrast text हर component surface पर चलना चाहिए |
| neutral.11/12 on हर family.3 | Gate | **Guarantee (gate)** ✓ | Neutral text रंगीन tint पर — असली product इस्तेमाल |
| on.family.9/10 (label on solid) | Gate 4.5; HC में large-text 4.5 | **Guarantee (gate), HC सीमा घोषित** ✓ | Button label normal text है; HC में 7 असंभव है mid-solid पर, इसलिए large-text kind ईमानदार है — बस "AAA" मत कहो |
| family.8 on family.1, 2 (strong border) | Gate 3.0 / HC 4.5 | **Guarantee (gate)** ✓ | 1.4.11; brief का "borders advisory" ग़लत था (D5) |
| family.7 on family.1 (interactive border) | Contract नहीं | **फ़ैसला चाहिए:** gate या "सजावट है" घोषित | बीच की स्थिति ख़तरनाक (§4.7) |
| family.6 on family.1 (subtle border) | Contract नहीं | **Advisory (warning-only)** | Non-interactive separator जानकारी नहीं देता; 3:1 माँगना design को भारी करेगा। Warning इसलिए ताकि बिल्कुल ग़ायब न हो |
| Focus ring (primary.8) on neutral.1, 2 और primary.3 | **Contract नहीं** | **Guarantee (gate) 3:1 / HC 4.5** | 2.4.7 + 1.4.11; keyboard user के लिए सबसे ज़रूरी indicator |
| Placeholder (neutral.11 on neutral.1/3) | Contract नहीं (neutral.11 on 1 gate है, पर placeholder नाम से नहीं) | **Guarantee (gate) 4.5, नाम के साथ** | Placeholder exempt नहीं (§6.1); नाम होगा तो कोई उसे हल्का नहीं करेगा |
| Disabled (neutral.8 on neutral.3) | Warn-only 3.0 / HC 4.5 | **Warning-only** ✓ | WCAG inactive exemption; फिर भी पढ़ा जा सके इसलिए warning सही है। APCA Lc 30 भी disabled के लिए floor सुझाता है — advisory मेल खाता है |
| Categorical chart marks on bg | Contract नहीं | **Guarantee (gate) 3:1** जब pack आए | 1.4.11 graphical objects |
| CVD confusion (semantic solids) | Warning ΔEOK < 0.07 | **Warning-only** ✓ | Threshold heuristic है, law नहीं; fix रंग नहीं, icon/label है (1.4.1) |
| Collision (brand vs semantic) | Warning | **Warning-only** ✓ | Meaning की चेतावनी है, contrast fail नहीं |
| Gradient/image/alpha text | कुछ नहीं | **Advisory doc नियम**; alpha token आए तो composite gate | Engine ये surfaces नहीं बनाता; झूठी guarantee से advisory ईमानदार है |

नया हिसाब (प्रस्ताव): आज 104 contracts/mode-group + own-3 पर 11 (8) + focus (2–3) + placeholder नाम (0 नया, neutral.11-on-3 पहले से है — सिर्फ़ alias/घोषणा) + step 6 advisory (8, warning-only) + step 7 फ़ैसला (8 अगर gate) = **~122–130/mode-group, ~488–520 pair results**। गिनती से ज़्यादा ज़रूरी है कि हर contract के साथ वजह लिखी हो — ऊपर वाली table ही वो वजह है।

### 6.5 Yellow-hue focus solving

समस्या: पीला ring सफ़ेद bg पर ग़ायब होता है — `#FACC15` on white ≈ 1.53:1 (secondary measure), 3:1 से बहुत नीचे। हमारे numbers में yellow primary-8 on neutral-1 = 3.24 (light) पास है, क्योंकि solver ने step 8 को गहरा (`#A28A55`, एक muted olive-gold) कर दिया है। यानी हमारा focus उम्मीदवार पास तो है, पर वो "पीला" नहीं रहा — वही warning-olive वाली कीमत।

सही हल तीन परतों में है:

1. **दो-रंग का focus indicator:** अंदर सफ़ेद/गहरा outline + बाहर brand ring (या उल्टा), ताकि किसी एक adjacent color पर निर्भर न रहना पड़े। ये तकनीक adjacent-colors नियम का सीधा जवाब है — ring के दोनों तरफ़ के रंगों में से कम से कम एक 3:1 देगा।
2. **Focus token अलग solve करो:** focus रंग को solid से copy मत करो; उसे bg के against 3:1 (HC 4.5) पर solve करो, hue रखकर L घटाकर — जैसे हमारा step 8 करता है, पर नाम और contract के साथ। Yellow में ये olive-gold बनेगा; स्वीकार करो और घोषित करो।
3. **आकार भी:** AAA 2.4.13 के हिसाब से कम से कम 2px perimeter — पतली 1px पीली रेखा ratio पास करके भी नहीं दिखेगी। Engine token के साथ width की guidance दे।

Dark में yellow focus आसान है (primary-9 on neutral-1 = 8.60) — समस्या सिर्फ़ light mode की है।

### 6.6 Forced-colors, prefers-contrast, dark + increased

- **Forced-colors (Windows Contrast Themes):** browser author colors को system palette से बदल देता है — `color`, `background-color`, `border-color`, `outline-color`, SVG fill/stroke force होते हैं; `box-shadow`/`text-shadow`/gradient background हट जाते हैं (MDN: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors)। Engine का काम: adapter CSS में `@media (forced-colors: active)` block दो जहाँ tokens system colors से map हों — text `CanvasText` on `Canvas`, button `ButtonText` on `ButtonFace`, focus `Highlight`, disabled `GrayText`, link `LinkText`। `forced-color-adjust: none` सिर्फ़ वहाँ जहाँ रंग ही जानकारी है (color swatch, syntax highlight), text पर कभी नहीं। Research-premium में forced-colors block का ज़िक्र है — वो adapter में है या नहीं, इस research में verify नहीं हुआ: **UNKNOWN**।
- **prefers-contrast:** `more` पर HC mode चुनो, `less` पर dimmed जैसा नरम variant (Primer dimmed की सोच) — पर `less` कभी default को fail न करे; ये user की पसंद है, guarantee की सीमा घोषित रहे। Chrome guidance भी यही कहती है: prefers-contrast baseline fail को ठीक नहीं करता, सिर्फ़ मज़बूत करता है (https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/color)।
- **Dark + increased:** हमारा dark-HC यही है — गहरा bg (0.085), ऊँचा text target (7), मज़बूत border (4.5)। Apple चेतावनी देता है कि dark + increase-contrast में कुछ जगह dark text और कम दिख सकता है — इसलिए दोनों अक्ष अलग-अलग test करो, सिर्फ़ light-HC नहीं (https://developer.apple.com/design/human-interface-guidelines/dark-mode)। हमारे measure में dark-HC सब पास है, पर text overshoot (13.98/18.77) वहाँ सबसे ज़्यादा है — HC user के लिए ये ठीक हो सकता है, फिर भी band (§5.2) वहाँ भी लागू हो।


---

**Checklist (Section 7):** [x] WCAG/APCA/WCAG3 स्थिति [x] pair-graph table [x] yellow focus [x] forced-colors/prefers-contrast

---

## 8. CVD + data-viz rules (numbers सहित)

> नोट: यह section और Section 9 का मूल research Roman Hindi में लिखा गया था (भाषा नियम से विचलन, QA ने दर्ज किया); content पूरा है। Devanagari रूपांतरण 2026-12-24 implementation round (fix #10) में पूरा हुआ — technical terms, numbers, citations और code examples वैसे ही रखे गये हैं।

## 2. Phase 7 — CVD science

### 2.1 Prevalence — कितने लोग, कौनसी type (sourced numbers)

Congenital CVD के classic numbers (Northern European ancestry पर सबसे
ज़्यादा data है; ancestry के हिसाब से rate बदलता है — ये caveat हर
जगह लगेगा):

| Type | Males | Females | Note |
|---|---|---|---|
| Overall congenital | ~8% | ~0.5% | 1 in 12 men, 1 in 200 women |
| Deuteranomaly (M shifted) | ~5% | ~0.35–0.4% | सबसे आम एक type — आधे से ज़्यादा cases |
| Protanomaly (L shifted) | ~1% | ~0.01–0.03% | |
| Protanopia (L absent) | ~1% | ~0.01–0.02% | Red गहरा भी लगता है |
| Deuteranopia (M absent) | ~1.2–1.5% | ~0.01% | |
| Tritanopia (S absent) | ~0.008% | ~0.008% | Autosomal — दोनों sexes बराबर; अक्सर acquired (बीमारी/उमर) भी होता है |
| Achromatopsia | ~0.003% order | same | बहुत rare; सिर्फ़ lightness |

Sources: Webvision/NCBI prevalence table
https://www.ncbi.nlm.nih.gov/books/NBK11538/table/ch28kallcolor.T1/ ;
Machado paper abstract "~200 million people worldwide"
http://profs.ic.uff.br/~laffernandes/content/publications/journal/2009_tvcg_15(6)/machado_oliveira_fernandes-tvcg-15(6)-2009-corrected.pdf

**Engine के लिए मतलब, point-wise:**

- **Anomalous trichromacy dichromacy से ~2.5 गुना आम है** (males में
  ~6.3% vs ~2.4%). हम सिर्फ़ severity 1.0 (dichromacy) simulate करते
  हैं — मतलब सबसे आम user (deuteranomaly, mild-medium) हमारे test
  में है ही नहीं. Severity 1.0 worst-case है, इसलिए gate के लिए ठीक
  है, पर "user को ऐसा दिखेगा" preview के लिए ग़लत है — preview
  severity ~0.6 पर ज़्यादा सच होगा. दोनों चाहिए: gate 1.0, preview 0.6.
- Deutan >> protan >> tritan prevalence में. Gate तीनों पर रखो, पर
  fix की priority deutan पहले. हमारा worst pair warning–danger deutan
  में ही है (0.010) — सही जगह दर्द है.
- Tritan congenital इतना rare है की tritan gate को deutan के बराबर
  weight देना categorical palette को बिना वजह बंधता है (Tol Bright
  हमारे tritan test में 0.033 पर "fail" है, §3.5 — palette ख़राब नहीं,
  हमारा tritan model approximate है और weight ज़्यादा है). सलाह:
  tritan = warning-only, gate protan+deutan पर.
- Acquired CVD (diabetes, glaucoma, उमर, दवाई) prevalence table में
  नहीं है — असल user base में CVD इससे ज़्यादा होगा. UNKNOWN exact number.

### 2.2 Simulation models — accuracy और सीमा

| Model | तरीक़ा | कहाँ सही | कहाँ ग़लत / सीमा |
|---|---|---|---|
| Brettel–Viénot–Mollon 1997 | LMS space में 2 half-planes पर projection; anchors 475/575 nm (protan/deutan), 485/660 nm (tritan) | Dichromacy का reference model; tritan भी सही structure में | Severity dial नहीं; tritan anchor एक acquired case के data पर — पतला data; output sRGB gamut से बाहर जा सकता है (clamp distortion) |
| Viénot–Brettel–Mollon 1999 | एक plane = एक matrix (protan/deutan half-planes लगभग co-planar हैं) | Protan/deutan dichromacy, fast, gamut के अंदर रहता है | **Tritan के लिए single matrix ग़लत है** — half-planes दूर हैं. Wickline rounded matrices इसी की बिगड़ी हुई copy हैं, gamma RGB पर चलाये जाते हैं — core में कभी नहीं |
| Machado–Oliveira–Fernandes 2009 | Cone sensitivity shift; severity 0.0–1.0 step 0.1, 11 matrices/type, **linear RGB** | एकमात्र model जो anomalous + dichromacy एक साथ देता है; authors ने CVD users के साथ validate किया | Tritan: authors ख़ुद कहते हैं shift model tritanopia तक सच में नहीं पहुँचता — approximate label लाज़मी. Matrices average observer के हैं, व्यक्ति-व्यक्ति फ़र्क़ रहता है |

Sources: Machado paper ऊपर वाला URL; DaltonLens (MIT, तीनों models का
reference implementation) https://github.com/DaltonLens/DaltonLens-Python ;
research-notes §3.

**Accuracy का सच:** तीनों models "average dichromat को ये रंग कैसा
लगेगा" का estimate हैं, diagnosis नहीं, और किसी एक व्यक्ति की perception
का guarantee नहीं. Design decision के लिए सही सवाल "model exact है?"
नहीं, "दो रंग confusion line पर एक दूसरे के कितने क़रीब गिरते हैं?"
है — वही ΔEOK simulated distance measure करता है. इसलिए:

- Gate के लिए एक model काफ़ी है (Machado 1.0), पर **release से पहले
  Brettel से cross-check** होना चाहिए: अगर Machado pass बोले और
  Brettel fail, तो number भरोसेमंद नहीं. अभी cross-check है ही नहीं.
- Gamma-encoded RGB पर matrix लगाना सबसे आम ग़लती है — हम linear
  पर लगाते हैं, ये सही है और test से lock होना चाहिए (white
  white रहे, grey grey रहे — matrix rows का sum 1 है, ये property test
  बनता है).
- Clamp: simulated color gamut से बाहर जाये तो per-channel clamp hue
  बदल देता है. ΔE gate के लिए clamp के बाद का ΔE ही "screen पर
  दिखने वाला" है, इसलिए clamp ग़लत नहीं — पर report में ये लिखना
  चाहिए की number clamped rendering का है.

### 2.3 Semantic separation — ΔE floor कितना हो, और हमारा हाल

**Floor का सच:** कोई primary source "semantic solids के बीच simulated
ΔEOK ≥ X" नहीं कहता. ये हमारा heuristic है और ऐसे ही label होगा.
पर number चुनने की वजह दी जा सकती है:

- ΔEOK 0.02 ≈ 1 JND (just noticeable difference) order का है — पास-पास
  रखे swatches में फ़र्क़ दिखना शुरू होता है.
- Chart/semantic पहचान "पास रखा swatch" नहीं है — अलग जगह, छोटा
  mark, एक नज़र में पहचान. इसके लिए 3–4 JND चाहिए, इसलिए **0.07
  (≈3.5 JND) एक defensible heuristic है** — न law है, न अंदाज़ा बिना
  वजह का. Benchmark: Okabe-Ito 8-color palette का min CVD ΔEOK हमारे
  ही model से **0.076** आया — मतलब दुनिया की सबसे मशहूर CVD-safe
  palette भी 0.07 के just ऊपर है. Floor 0.10 रखते तो Okabe-Ito भी
  fail होता. **0.07 सही जगह है; इससे ऊपर मत बढ़ाओ, नीचे मत गिराओ.**
- दो-tier floor बेहतर होगा: **fail < 0.04** (≈2 JND, सच में confusable),
  **warn 0.04–0.07**, **pass ≥ 0.07**. अभी एक ही threshold है, इसलिए
  0.065 और 0.010 एक ही "warning" में गिरते हैं — जबकि एक चलेगा, दूसरा
  बिल्कुल नहीं.

**हमारा measured हाल (6 seeds, light+dark, step-9 solids):**

| Pair | Mode | Authored ΔEOK | Protan | Deutan | Tritan | Verdict |
|---|---|---|---|---|---|---|
| warning–danger | light | 0.177 | 0.098 | **0.010** | 0.154 | ❌ deutan में एक ही रंग |
| success–info | light | 0.157 | 0.149 | 0.144 | **0.026** | ❌ tritan में confusable |
| success–info | dark | 0.183 | 0.174 | 0.168 | **0.028** | ❌ tritan |
| बाक़ी pairs (success–warning, success–danger, warning–info, danger–info) | दोनों | — | सब ≥0.07 (worst list में नहीं आये) | | | ✅ |

वजह साफ़ है: warning (hue 80°) और danger (hue 27°) deutan confusion
line पर एक ही जगह गिरते हैं, और दोनों का L एक है (0.62), तो बचा
कुछ नहीं. Success (150°) और info (217°) tritan में वही हाल.

### 2.4 Lightness separation strategy — असल fix यही है

Hue confusion CVD में खो जाता है, **lightness नहीं खोता** (protan में red
गहरा होता है, ये भी एक signal है). इसलिए semantic solids को hue के
साथ-साथ lightness में भी अलग रखो:

- **Rule (proposed):** Semantic solids के L में कम से कम **ΔL 0.08–0.10**
  का फ़र्क़ उन pairs के बीच जो CVD में confuse होते हैं. ΔL 0.10 अकेला
  ΔEOK 0.10 देता है — floor से ऊपर, hue कुछ भी करे.
- **कौन ऊपर, कौन नीचे — convention:** Warning हलका (yellow family
  स्वाभाविक रूप से हलकी है), danger गहरा, success बीच, info
  success से गहरा या हलका — एक fixed ladder: मसलन light mode में
  warning L≈0.72, success L≈0.62, danger L≈0.55, info L≈0.52 (numbers
  solver को contrast contracts के साथ solve करने हैं, ये सिर्फ़
  direction है). Dark mode में ladder उलटा नहीं, वही order रखो ताकि
  पहचान mode के पार बने.
- **क़ीमत:** Step-9 का "सब families एक L" वाला Radix-style symmetry
  टूटेगा; on-solid text contrast हर solid पर अलग solve होगा (warning
  हलका → on-warning गहरा text, जो अभी भी है). ये क़ीमत सही है —
  symmetry से ज़्यादा पहचान ज़रूरी है.
- **Icon/label फिर भी लाज़मी है.** WCAG 1.4.1: रंग अकेला मतलब नहीं
  ले जा सकता. Lightness separation रंग को मददगार बनाता है, अकेला
  signal नहीं. Validator का fix text ये सही कहता है — पर सिर्फ़ warning
  देना और solver में कुछ न करना आधा काम है; ladder solver में आये
  तो warning अक्सर ग़ायब ही हो जायेगी.
- यही strategy categorical में पहले से है (3 L bands) — इसलिए
  categorical semantic से बेहतर perform करता है. Spec §7.4 का
  "lightness तक़रीबन बराबर" categorical के लिए पुरानी सलाह है
  (ColorBrewer qualitative के लिए कहता है, जहाँ मक़सद "कोई category
  चिल्लाये नहीं" है); CVD-safety के लिए हलका L फ़र्क़ (bands) बेहतर
  है, बस एक band दूसरे से इतना दूर न हो की रैंकिंग लगे. Bands
  0.48/0.58/0.68 (ΔL 0.10) सही order के हैं.

---

## 3. Phase 7 — Data-viz palette generation rules (numbers के साथ)

पहले data की type, फिर palette — ग़लत type की palette सबसे बड़ी ग़लती
है. ColorBrewer का तीन-type वाला frame आज भी reference है:
sequential (ordered low→high, lightness steps), diverging (meaningful
midpoint, दोनों तरफ़ dark contrasting hues, बीच हलका), qualitative
(nominal categories, hue फ़र्क़, हलका lightness फ़र्क़)
https://colorbrewer2.org/learnmore/schemes_full.html

### 3.1 Categorical (qualitative)

| Rule | Number | वजह / source |
|---|---|---|
| एक chart में रंग | **5–6 आराम से, 7 max बिना label के, 8 label के साथ** | Atlassian 5–6 कहता है, categorical tokens 1..8 देता है https://atlassian.design/foundations/color/data-visualization-color ; ColorBrewer qualitative colorblind-safe सिर्फ़ ≤4 classes तक ज़्यादातर schemes में https://blogs.sas.com/content/iml/2023/02/01/colorblind-safe-palettes-sas.html |
| Min pairwise simulated ΔEOK | **≥0.07 pass, 0.04–0.07 warn, <0.04 fail** | §2.3; Okabe-Ito benchmark 0.076 |
| Lightness bands | 2–3 bands, ΔL ≈0.10, कुल range ≤0.22 | CVD में lightness बचता है; ज़्यादा range = रैंकिंग का झूठा signal |
| Chroma | C ≈0.10–0.17 (OKLCH), सब पर तक़रीबन बराबर | एक रंग चिल्लाये नहीं; ज़्यादा chroma gamut clamp खाता है |
| Background contrast | हर mark **≥3:1** background से (WCAG 1.4.11); text 4.5:1 | https://www.w3.org/WAI/planning/arrm/visual-designer/ |
| Sequence | Fixed order, हर chart में वही; prefix-stable (n=4 palette n=8 के पहले 4 ही हों) | पहचान बनती है; हमारा greedy maximin prefix-stable है ✅ measured |
| Mode identity | Light/dark में hue order वही, सिर्फ़ L band shift | अभी टूटता है (D6) |
| ज़्यादा categories | Group करो, "Other" बनाओ, facet/small multiples, direct label | रंग बढ़ाना हल नहीं है |

**हमारा measured हाल (n × mode, 6 seed-hues, min CVD ΔEOK range):**

| n | Light min–max | Light pass | Dark min–max | Dark pass |
|---|---|---|---|---|
| 4 | 0.110–0.145 | 6/6 | 0.111–0.140 | 6/6 |
| 5 | 0.104–0.134 | 6/6 | 0.101–0.117 | 6/6 |
| 6 | 0.100–0.103 | 6/6 | 0.094–0.101 | 6/6 |
| 7 | 0.076–0.100 | 6/6 | 0.073–0.093 | 6/6 |
| 8 | 0.066–0.092 | 5/6 | 0.059–0.085 | 4/6 |
| 9 | 0.057–0.089 | 3/6 | 0.055–0.074 | 3/6 |
| 10 | 0.054–0.068 | 0/6 | 0.049–0.058 | 0/6 |
| 12 | 0.044–0.055 | 0/6 | 0.045–0.054 | 0/6 |

मतलब: **n≤7 पर हमारा generator सच में अच्छा है** (सब pass, margin
के साथ). n=8 किनारे पर है — seed पर निर्भर. n≥10 पर 0.07 floor इस
gamut/L-band में मुमकिन ही नहीं. सलाह: default n=6 या 7 रखो; n=8
"best effort + separation report" label के साथ; n>8 API से हटाओ या
"unsafe, label लाज़मी" warning के साथ दो. Solver का hard-coded 8
(`solver:797`) default seed पर ही fail देता है — ये सबसे पहले बदलो.

**Generator की और कमज़ोरियाँ (challenge):**

- Candidate pool 36 golden-angle hues × 3 L = 108 candidates; greedy
  maximin local optimum पर रुकता है. Pool बड़ा करना (hue step 5°,
  L bands 4, chroma 2 levels) सस्ता है और n=8 pass rate बढ़ायेगा.
  UNKNOWN कितना — measure करके ही बोलो.
- Objective authored + तीनों CVD को बराबर weight देता है; tritan को
  कम weight दो (§2.1) तो protan/deutan margin बढ़ेगा.
- Background contrast objective में है ही नहीं (D4) — L=0.68 band light
  mode में 3:1 fail करता है. या band 0.64 तक लाओ, या contrast को
  candidate filter बनाओ (mark vs mode background ≥3:1).
- Seed hue chart-1 है पर exact brand solid नहीं (D7) और chart-8 वही
  hue दोहराता है. Brand को exact पहला रंग बनाओ (§3.6), और उसी hue
  को pool से हटाओ.

### 3.2 Sequential

- **Lightness monotonic लाज़मी** — एक ही direction, कोई reversal नहीं.
  Reversal झूठी boundary बनाता है क्योंकि आँख edge lightness से
  ढूँढती है. Viridis L* 15→91 monotonic है; jet/rainbow में lightness
  3 बार direction बदलता है — इसलिए rainbow मना है.
  https://www.spatialworkflow.io/map-colour-explained/
- Single-hue (हलका→गहरा) सबसे safe; multi-hue perceptually uniform
  (viridis/cividis family) ज़्यादा range देता है. Cividis ख़ास तौर पर
  red-green CVD के लिए optimize है — normal और CVD viewer को लगभग
  एक जैसा दिखता है. https://scifigure.org/blog/scientific-color-palettes
- Discrete classes: **5 आराम से, 7 max, 9 hard cap** (ColorBrewer
  sequential 3–9 classes). Class के बीच ΔL बराबर रखो (perceptual
  step बराबर), data step बराबर होना ज़रूरी नहीं — legend में break
  values लिखो.
- Direction: light background पर हलका=low, गहरा=high; dark background
  पर उलटा (हलका=high) ताकि "ज़्यादा = ज़्यादा दिखे" बने रहे. एक ही
  product में direction कभी मत बदलो.
- Heatmap cell text: हर cell पर text contrast अलग check करो — viridis
  के 9 steps में white text 4 पर, black text 5 पर 4.5:1 pass करता है;
  बीच वाले steps पर दोनों fail हो सकते हैं, वहाँ label बाहर रखो
  या cell बड़ा करो.
- **Engine में sequential है ही नहीं.** बनाना हो तो: brand/neutral hue
  पर L ramp (OKLCH, monotonic), chroma बीच में ज़्यादा किनारों पर कम,
  5/7/9 class discrete + continuous stops दोनों export, CVD simulated
  monotonicity test (simulated L भी monotonic रहे).

### 3.3 Diverging

- सिर्फ़ तब जब **meaningful midpoint** हो (zero, target, average).
  Midpoint नहीं तो diverging palette झूठा midpoint invent करता है.
- Midpoint neutral हलका (gray/cream), असली value पर anchored — data
  range के बीच पर नहीं. दोनों arms के perceptual steps बराबर;
  एक arm लंबा हो तो दूसरी arm के रंग omit करो, scale मत खींचो
  (ColorBrewer की सलाह, ऊपर वाला URL).
- Hue pair: **blue–orange या purple–orange** CVD-safe; red–green
  diverging मना (deutan में दोनों arm एक हो जाते हैं); red–blue चलेगा
  पर red arm protan में गहरा होगा — lightness ladder दोनों arm पर
  symmetric रखो ताकि order बचे.
- Classes: odd number (5/7/9/11), बीच वाली class midpoint. ColorBrewer
  diverging 3–11 classes, ज़्यादातर colorblind-safe (RdYlGn, Spectral
  नहीं).
- **Engine में diverging भी नहीं है.** Semantic danger/success से
  red-green diverging बनाना सबसे आम ग़लती होगी — बनाना हो तो
  info(blue)–warning(orange) arm default रखो.

### 3.4 Heatmap ख़ास rules

- Sequential या diverging ही चलेगा, categorical कभी नहीं.
- Cell के बीच 1px gap/border background रंग का — adjacent cells का
  contrast 3:1 आपस में मुमकिन नहीं (gradient है), इसलिए separator +
  legend + hover/label ही पहचान है. WCAG 1.4.11 adjacent rule
  touching segments (pie/stacked) पर लगता है; heatmap में separator
  वही काम करता है.
- Scale anchor: vmin/vmax fixed रखो panels के पार; हर panel अपना
  scale = झूठी तुलना.
- Missing data = अलग neutral pattern/grey + legend entry, scale का
  रंग कभी नहीं (Tol pale grey `#DDDDDD` missing के लिए देता है).

### 3.5 Chart rules (palette से आगे)

- **रंग अकेला signal कभी नहीं** (WCAG 1.4.1): direct label, marker
  shape, dash pattern, या table — एक लाज़मी. Legend अकेला काफ़ी नहीं जब
  series ज़्यादा हों; line के आख़िर में direct label best है.
- Marks ≥3:1 background से; touching segments (pie, stacked bar) आपस
  में 3:1 या separator; crossing lines को आपस में 3:1 नहीं चाहिए.
- Gridline/axis: पढ़ने के लिए ज़रूरी हो तो 3:1, वरना हलकी चलेगी
  पर tick label text 4.5:1 हमेशा.
- Status chart (success/warning/danger) में semantic रंग + icon/label;
  categorical palette से status मत बनाओ, और status रंग categorical
  series में मत घुसाओ — मतलब घुल जायेगा. Atlassian के अलग
  `color.chart.success/warning/danger/information` (+`.bold`) tokens
  यही करते हैं.
- Highlight एक series को करना हो तो बाक़ी neutral grey (`color.chart.neutral`
  वाला तरीक़ा), सब को रंग-बिरंगा करके एक को चिल्लाना मत बनाओ.
- Benchmark palettes से सीख: Okabe-Ito 8 (black समेत) min CVD ΔEOK
  0.076 हमारे model से; Tol Bright 7 का 0.033 (tritan pair blue–green),
  Tol Muted 9 का 0.052, Tol Vibrant 7 का 0.061. मतलब मशहूर
  "colorblind-safe" palettes भी हमारे सख़्त तीनों-CVD 0.07 gate पर
  fail होती हैं — या तो gate tritan पर नरम करो, या ये मान कर
  चलो की हमारा दावा उनसे सख़्त है और n≤7 पर ही रखो.
  Okabe-Ito hex: `#E69F00 #56B4E9 #009E73 #F0E442 #0072B2 #D55E00
  #CC79A7 #000000` — note करो yellow `#F0E442` white पर 1.32:1 है,
  mark के रूप में fail; palette safe होना और हर रंग का background
  contrast अलग बात है (D4 वाली ग़लती वहाँ भी है).

### 3.6 Colorblind-safe ordering + brand color in charts

- **Ordering:** Sequence fixed रखो; पहले 3 रंग सबसे दूर-दूर रखो
  (ज़्यादातर chart 2–4 series के होते हैं) — greedy maximin ये ख़ुद
  करता है ✅. Category को रंग assignment data order से नहीं, category
  identity से बाँधो (एक category = हमेशा वही रंग, हर chart में) —
  ये token से आगे की app-level ज़िम्मेदारी है, doc में लिखो.
- **Brand रंग chart में:** एक series वाला chart = brand रंग
  (`color.chart.brand` वाला rule). Multi-series में brand पहला रंग हो
  सकता है **अगर** (a) exact brand solid हो, आधा-मिलता रंग नहीं,
  (b) background contrast ≥3:1 pass करे, (c) बाक़ी series उससे CVD
  distance रखें. Brand hue semantic zone में हो (लाल brand) तो chart-1
  danger जैसा लगेगा — वहाँ brand को chart से बाहर रखो, neutral +
  categorical use करो. Brand रंग को status मतलब कभी मत दो.
- हमारा हाल: chart-1 brand hue का नया रंग है (exact नहीं), chart-8
  वही hue दोहराता है — दोनों ठीक करो (D7).

### 3.7 CVD diagnostics challenge (validator)

अभी: semantic solids, तीनों CVD, एक threshold, warning-only, fix =
icon/label सलाह. होना चाहिए:

1. दो-tier severity (fail <0.04, warn <0.07) — §2.3.
2. Scope बढ़ाओ: semantic text steps (11) आपस में, brand solid vs
   semantic solids CVD में, chart series min separation (passes=false
   diagnostic बने, छुपा न रहे), marks vs background contrast.
3. Tritan warning-only label के साथ (approximate model + rare).
4. Severity 0.6 preview number भी report में (आम user का हाल), gate
   1.0 पर ही रहे.
5. Fix सलाह में lightness ladder का number दो ("warning को ΔL +0.10
   हलका करो") — सिर्फ़ "icon लगाओ" आधी सलाह है जब solver ख़ुद
   रंग बना रहा है.

---

**Checklist (Section 8):** [x] prevalence [x] ΔE floors [x] categorical/sequential/diverging/heatmap [~] भाषा Roman Hindi (विचलन दर्ज)

---

## 9. Token + export architecture (valid examples सहित)

## 4. Phase 8 — Token architecture

### 4.1 तीन layers — primitive → semantic → component

| Layer | क्या है | Example | कौन use करे | बदलने का असर |
|---|---|---|---|---|
| Primitive (reference/base/global) | Raw scale, मतलब नहीं | `color.primary.9`, `color.neutral.12` | सिर्फ़ semantic layer | सब जगह असर — ध्यान से |
| Semantic (alias/functional/system) | मतलब वाला नाम, primitive को alias | `color.text`, `color.background.brand.bold` | Components, app code | एक जगह बदलो, theme बदला |
| Component | एक component के हिस्से | `button.primary.background.hovered` | सिर्फ़ वही component | सिर्फ़ वही component |

तीनों बड़े systems यही करते हैं, नाम अलग हैं: Material
ref→sys→comp, Fluent global→alias→component, Primer base→functional→
component/pattern. Primer साफ़ कहता है base tokens direct use कभी
नहीं, functional ही API है
https://github.com/primer/primitives/blob/HEAD/contributor-docs/design/color-scales.md ;
Fluent alias layer पर theming होती है, components alias consume करते
हैं https://fluent2.microsoft.design/color-tokens

**हमारा हाल:** Primitive मज़बूत (8×12 + on-solid). Semantic आधा और
adapter-भिन्न (D11–D13). Component layer ग़ायब (D14). सबसे बड़ा risk:
user primitive सीधा use करेगा क्योंकि semantic set छोटा है — फिर
rebrand/theme change में हर जगह हाथ लगेगा. Semantic set को पहले
पूरा करो (एक canonical list, सारे adapters वही), component tokens
बाद में (button/input/card/badge/alert के ~30 tokens काफ़ी हैं शुरू में).

**Canonical semantic list (proposed, CSS/DTCG दोनों में एक):**
background, surface, surface-subtle, surface-hover, surface-active,
surface-strong, border-subtle, border, border-strong, text, text-muted,
text-disabled, text-inverse, brand, brand-hover, brand-active, on-brand,
brand-subtle, brand-text, brand-border, link, focus, और हर semantic
family (success/warning/danger/info) के लिए: solid, solid-hover,
on-solid, subtle, text, border — कुल ~45 tokens. Chart: chart-1..8,
chart-brand, chart-neutral, chart-success/warning/danger/info.
ये list अभी के CSS set का superset है; DTCG को इस तक बढ़ाना है.

### 4.2 Naming grammar compare — Atlassian vs Radix vs Material (+Primer/Fluent)

| System | Grammar | Example | ताक़त | कमज़ोरी |
|---|---|---|---|---|
| Atlassian | `color.<property>.<role>.<emphasis>.<state>` | `color.background.brand.bold.hovered`, `color.text.subtle`, `color.chart.categorical.1` | मतलब से चुनो, look से नहीं; emphasis ladder subtlest→boldest; state नाम में | लंबे नाम; emphasis शब्दों का मतलब सीखना पड़ता है |
| Radix | `<scale>-<step>` (1–12), alpha `<scale>-a<step>` | `--blue-9`, `--blue-a3`, `--accent-contrast` | Step = job (1–2 bg, 3–5 component, 6–8 border, 9–10 solid, 11–12 text); हर scale में वही मतलब; alpha+P3 variants | मतलब नाम में नहीं — step job याद रखो; semantic alias ख़ुद बनाओ (Radix aliasing guide देता है https://www.radix-ui.com/colors/docs/overview/aliasing) |
| Material 3 | `--md-sys-color-<role>[-container\|-fixed]`, `on-<role>` pair | `--md-sys-color-primary`, `--md-sys-color-on-primary-container`, `surface-container-high` | हर fill के साथ on- pair लाज़मी — contrast pair में बंधा है; tonal palette से generation | Role list लंबी; container/fixed/inverse सीखना पड़ता है; HCT बिना नाम ही नाम है |
| Primer | `<fg\|bg\|border>Color-<role>[-muted\|-emphasis]`, component `<comp>-<property>-<state>` | `--fgColor-muted`, `--bgColor-accent-emphasis`, `--button-primary-bgColor-hover` | Property पहले — CSS में ढूँढना आसान; muted/emphasis दो ही level, simple | fg/bg संक्षिप्त नाम नये logo को समझाने पड़ते हैं |
| Fluent | `color<Scope><Property><Level/State>` camelCase | `colorNeutralForeground1`, `colorBrandBackgroundHover`, `colorStatusDangerForeground1` | Scope (Neutral/Brand/Status) साफ़; level number emphasis देता है | CamelCase CSS var में अजीब; number का मतलब (1 सबसे मज़बूत) उलटा लग सकता है |

Sources: Atlassian https://atlassian.design/foundations/color/data-visualization-color
और token examples https://atlassian.design/components/tokens/examples ;
Radix https://www.radix-ui.com/colors और
https://www.radix-ui.com/themes/docs/theme/color ; Primer ऊपर वाला URL;
Fluent ऊपर वाला URL. Material role list research-notes §5.11 में है,
m3.material.io से build time पर re-verify UNKNOWN (§9).

**हमारे लिए सलाह:** अपना grammar Atlassian के क़रीब रखो क्योंकि
semantic मतलब वही सबसे साफ़ है, पर नाम छोटे रखो:
`color.<property>.<role>[.<emphasis>][.<state>]` जहाँ property =
background/text/border/icon/chart. Primitive Radix-style step रखो
(जो है, सही है). Component: `<component>.<part>.<state>`. एक grammar
document बनाओ — अभी हर adapter अपना नाम invent करता है, canonical
नाम कहीं लिखा नहीं है. यही D11 की जड़ है.

### 4.3 DTCG 2025.10 — exact schema

Status: Final Community Group Report (2025-10-28), **W3C Standard नहीं**,
Standards Track पर नहीं — ये ईमानदारी हर जगह लिखो.
Color module: https://www.w3.org/community/reports/design-tokens/CG-FINAL-color-20251028/
Format module: https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/
Resolver module: https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/

**Color object exact schema:**

| Field | Required | Type | Rule |
|---|---|---|---|
| `$type` | token या parent group पर | `"color"` | Type guess करना मना है; inherit होता है |
| `$value.colorSpace` | हाँ | string, 14 में से एक | `srgb`, `srgb-linear`, `hsl`, `hwb`, `lab`, `lch`, `oklab`, `oklch`, `display-p3`, `a98-rgb`, `prophoto-rgb`, `rec2020`, `xyz-d65`, `xyz-d50` |
| `$value.components` | हाँ | array, exactly 3, number या `"none"` | Range CSS Color 4 के हिसाब से: oklch L 0–1 C ≥0 H degree; srgb 0–1; lab L 0–100; hsl S/L 0–100. `"none"` = missing/powerless (achromatic hue) |
| `$value.alpha` | नहीं | number 0–1 | न हो तो 1 मानो |
| `$value.hex` | नहीं | string `#rrggbb` | सिर्फ़ 6-digit sRGB fallback; alpha hex में नहीं जायेगा |

**Format rules:** token = `$value` वाला object; नाम `$` से शुरू नहीं,
`{ } .` नाम में नहीं; `$description`, `$deprecated` (true/false/string),
`$extensions` (vendor key, reverse-domain; न समझे तो preserve करो),
group पर `$extends` (inheritance, cycle error), `$root` (group का base
token). Object एक साथ token और group नहीं हो सकता.

**Alias rules:** `"$value": "{color.primary.9}"` — पूरा token reference,
value copy नहीं. Chain चलती है, cycle error है. Alias का `$type`
referenced token से आता है. `$ref` JSON Pointer form
(`{"$ref": "#/color/primary/9/$value"}`) part-of-value के लिए है —
tool support पतला, हम curly-brace ही emit करें (करते हैं ✅).
Alias semantic→primitive ही रखो; semantic→semantic chain 2 से ज़्यादा
मत बढ़ाओ (debug मुश्किल); primitive→primitive alias कभी नहीं.

**Resolver exact schema:**

| Field | Required | Rule |
|---|---|---|
| `$schema` | नहीं (सलाह है) | `https://www.designtokens.org/schemas/2025.10/resolver.json` |
| `name` | नहीं | System का नाम |
| `version` | हाँ | सिर्फ़ `"2025.10"` valid है — ये schema version है, तुम्हारे system का version नहीं |
| `description` | नहीं | |
| `sets` | नहीं | हर set: `{ "sources": [ { "$ref": "file.tokens.json" } ] }` — हमेशा शामिल; sources के अंदर बाद वाला जीतता है |
| `modifiers` | नहीं | हर modifier: `{ "contexts": { "light": [...sources], "dark": [...] }, "default": "light" }` — एक समय पर एक ही context; कम से कम 1 context (2+ सलाह); modifier set को include कर सकता है, दूसरे modifier को नहीं |
| `resolutionOrder` | **हाँ** | `[ { "$ref": "#/sets/core" }, { "$ref": "#/modifiers/theme" } ]` — merge order; बाद वाला conflict में जीतता है |

Output = modifiers के contexts का cross-product (4 theme × 2 brand = 8
permutations). Modifiers orthogonal रखो — theme और brand दोनों एक ही
token set करें तो result order पर निर्भर होगा, ग़लती पक्की.
Source: Terrazzo resolver guide https://terrazzo.app/docs/guides/resolvers/

**हमारा resolver** (`core-adapters.ts:246-266`) इस schema पर सही है:
sets.core = semantic file, modifiers.theme = 4 primitive files,
resolutionOrder core→theme. एक सुधार: semantic alias primitive को
point करता है और primitive modifier में आता है — merge के बाद alias
resolve होता है, ये सही pattern है. पर semantic file अकेली खोलो तो
alias dangling हैं — flat per-mode files इसीलिए साथ जाती हैं ✅.
कमी: chart/component tokens resolver में हैं ही नहीं (D13/D14), और
brand modifier का रास्ता documented नहीं.

### 4.4 CSS variables strategy

- नाम: `--color-<role>` semantic के लिए, `--color-<family>-<step>`
  primitive के लिए. एक prefix, हमेशा. (अभी यही है ✅)
- Value: OKLCH primary; जहाँ पुराना browser चाहिए वहाँ hex line पहले,
  OKLCH बाद में (cascade fallback). अभी semantic hex-only है (D12) —
  semantic को भी OKLCH करो, या बेहतर: semantic var primitive var को
  reference करे (`--color-brand: var(--color-primary-9)`) ताकि एक ही
  सच रहे और mode remap सिर्फ़ primitive पर लगे. **ये सबसे बड़ा
  सुधार है:** अभी हर mode block में सारी values दोबारा लिखी जाती
  हैं (tokens.css 678 lines, 30.7 KB measured); alias-var strategy से
  semantic block एक बार, mode block सिर्फ़ primitive — file छोटी,
  ग़लती कम.
- Mode selector: `:root` light, `:root[data-theme="dark"]` आदि (अभी
  है ✅) + `@media (prefers-color-scheme: dark)` default जब user ने
  choice न की हो — अभी ये नहीं है, app को data-theme लगाना पड़ता है.
  `color-scheme: light/dark` भी set करो (scrollbar/form control सही
  रंग लेते हैं) — अभी ग़ायब है.
- Alpha variant अलग token (`--color-primary-a3` Radix style या
  `color-mix()` से derived) — `opacity` hack नहीं. अभी alpha scale है
  ही नहीं; state layer/overlay के लिए चाहिए होगा.
- Forced-colors: `@media (forced-colors: active)` में semantic tokens को
  system colors पर map करो — Canvas/CanvasText (page/text),
  ButtonFace/ButtonText/ButtonBorder (control), Field/FieldText (input),
  Highlight/HighlightText (selected), LinkText (link), GrayText
  (disabled सिर्फ़), Mark/MarkText. Pair हमेशा साथ रखो
  (Highlight के साथ HighlightText). `forced-color-adjust: none` सिर्फ़
  वहाँ जहाँ रंग ही data है (chart swatch) और label साथ हो.
  Source: CSS Color Adjustment spec
  https://drafts.csswg.org/css-color-adjust/#pages-supported-color-scheme
  हमारा block आधा है (D19): chart duplicates हटाओ — forced-colors में
  8 series रंग से अलग हो ही नहीं सकती, वहाँ pattern/label ही रास्ता
  है, token में झूठी अलग पहचान मत दो; chart tokens को
  CanvasText/Highlight/GrayText/LinkText के 4 पर रखो और doc में
  "forced-colors में direct label लाज़मी" लिखो.

### 4.5 Tailwind v4 `@theme` dark strategy

Official docs (इस round में verify हुए): `@theme` में `--color-*`
namespace से color utilities बनती हैं और CSS variables भी emit होते
हैं; theme variables top-level ही होंगे, selector/media के अंदर nest
नहीं होंगे https://tailwindcss.com/docs/theme

तीन रास्ते हैं, एक चुनो और document करो:

1. **Var remap (हमारा current):** `@theme` में light values, फिर
   `:root[data-theme="dark"]` में वही `--color-*` remap. Utilities
   `var(--color-*)` use करती हैं इसलिए रंग बदल जाता है. कमी:
   `dark:` variant OS follow करता है — **`@custom-variant dark
   (&:where([data-theme="dark"], [data-theme="dark"] *));` जोड़ना लाज़मी
   है** ताकि दोनों एक ही switch पर चलें.
2. **`@theme inline` + semantic vars:** `:root`/`.dark` में raw semantic
   vars, `@theme inline { --color-surface: var(--surface); }` — value
   var reference हो तो `inline` लाज़मी है, वरना Tailwind `:root` पर
   resolve कर देगा और nested override नहीं चलेगा. Shadcn यही करता
   है. ये रास्ता semantic-first है — primitive utilities कम, मतलब
   वाली utilities ज़्यादा (`bg-surface`, `text-muted`).
3. **सिर्फ़ `dark:` variant:** हर जगह `bg-white dark:bg-zinc-950` —
   token system का फ़ायदा ख़त्म, मना करो.

सलाह: रास्ता 1 रखो (primitive + semantic दोनों utilities मिलती हैं),
`@custom-variant` जोड़ो, HC modes के लिए भी variant दो या doc में साफ़
लिखो की HC सिर्फ़ token remap से चलेगा. नाम की दिक़्क़त: `--color-text`
से `text-text` utility बनती है, `--color-border` से `border-border` —
अजीब पर चलता है; semantic नाम `foreground`/`line` रखने से
`text-foreground` साफ़ पड़ता है — ये breaking rename है, version के
साथ ही करो (§4.8). `--color-*: initial` से default Tailwind palette
बंद करना एक option है जब brand lock चाहिए — default मत करो,
user की मर्ज़ी.

### 4.6 MUI mapping — official values के साथ

MUI palette के 4 token/intention: `main` (लाज़मी), `light`, `dark`,
`contrastText` — न दो तो MUI ख़ुद बनाता है: light/dark `tonalOffset`
(default 0.2) से luminance shift करके, contrastText
`contrastThreshold` (default **3**, 3:1) से
https://mui.com/material-ui/customization/palette/

**Official MUI default values (light) — हमारे export से तुलना के लिए:**

| Token | MUI official | हमारा (seed `#2563eb` light) | Verdict |
|---|---|---|---|
| primary main/light/dark/contrastText | `#1976d2` / `#42a5f5` / `#1565c0` / `#fff` | `#2762e2` / `#6c8dcd` / `#1855dc` / `#f8fcff` | main/dark ठीक; light desaturated (step-8) |
| grey 50…900 | `#fafafa #f5f5f5 #eeeeee #e0e0e0 #bdbdbd #9e9e9e #757575 #616161 #424242 #212121` | neutral ramp से, 400→step6, 500→step8 (jump), 700/800 लगभग एक (`#616972`/`#5d636a`) | Scale का shape बिगड़ा है — grey monotonic बराबर step वाला होना चाहिए, अपनी अलग L ladder से बनाओ, 12-step से उठा कर नहीं |
| grey A100/A200/A400/A700 | `#f5f5f5 #eeeeee #bdbdbd #616161` | `#e8eff5 #d5dde5 #828991 #616972` | A100=200 duplicate हमारा भी, MUI का A100=100 है — accent grey असल में ज़्यादा saturated होता है, हम neutral ही दे रहे हैं |
| text primary/secondary/disabled | `rgba(0,0,0,0.87)` / `0.6` / `0.38` alpha | solid `#32363a` / `#5d636a` / `#828991` | Alpha vs solid: MUI alpha unknown bg पर composite होता है; हमारा solid सिर्फ़ अपने bg पर सही. Alpha दो: neutral-12 को alpha के साथ |
| background default/paper | `#fff` / `#fff` (light); dark दोनों `#121212` order | `#f9fcff` / `#f1f6fb` (paper गहरा ❌); dark `#050709`/`#080b0e` (paper हलका ✅) | Light में paper default से हलका या बराबर रखो |
| divider | `rgba(0,0,0,0.12)` | solid `#c9d1d9` | Alpha दो |
| action active/hover/selected/disabled/disabledBackground/focus | `rgba(0,0,0,0.54)` / `0.04` / `0.08` / `0.26` / `0.12` / `0.12` + opacity fields 0.04/0.08/0.38/0.12/0.12 | solid hex, opacity fields ग़ायब | सबसे बड़ा MUI deviation (D16) — alpha + opacity fields दोनों दो |
| contrastThreshold / tonalOffset | 3 / 0.2 | 4.5 / 0.2 | 4.5 accessibility के लिए बेहतर है पर note लिखो; tonalOffset explicit light/dark के साथ बेकार है, हटाओ या रखो तो वजह लिखो |

Source: MUI default theme viewer
https://mui.com/material-ui/customization/default-theme/?expand-path=$.palette.primary
और palette docs ऊपर वाला URL. Dark official: text
`rgba(255,255,255,0.87/0.6/0.38)`, divider `rgba(255,255,255,0.12)`,
action active `rgba(255,255,255,0.56)`, hover `0.08`, selected `0.16`
order के हैं — exact dark numbers build time पर default-theme viewer
से दोबारा verify करो (UNKNOWN list में है).

**contrastText का सच:** हमारा on-solid max-ratio चुनता है, इसलिए
error/warning/info/success पर गहरा text (`#100706` order) आता है
जबकि MUI convention white है. Number हमारे हक़ में है: error main
`#ef3231` पर गहरा text 4.90:1, white 4.06:1 (AA fail). मतलब हमारा
solid इतना हलका है की white text AA pass नहीं करता — या solid गहरा
करो (lightness ladder §2.4 यही भी ठीक करेगा) या गहरा text रखो
और doc में वजह लिखो. चुप-चाप white देना ग़लत होगा.

**light/dark बनाने का सही तरीक़ा:** Step-8/10 उठाना बंद करो.
`light` = main का L +0.08–0.12, chroma थोड़ा कम; `dark` = L −0.08–0.12
— एक ही hue family में tonal shift, MUI के tonalOffset वाले इरादे के
क़रीब. Dark mode में भी light main से हलका, dark main से गहरा ही
रहे (अभी luminance-sort ये guarantee देता है, पर रंग बिगाड़ कर).

### 4.7 Style Dictionary pipeline

Style Dictionary token compiler है: source files merge → references
resolve → per-platform transforms (नाम/value) → formats (CSS vars, JS,
Android, iOS, Compose…) https://styledictionary.com/info/tokens/
DTCG format v4 से first-class है; **2025.10 का full support अभी work
in progress है v5 में** — उनकी अपनी docs ये कहती हैं
https://styledictionary.com/info/dtcg/ इसलिए:

- हमारा DTCG export Style Dictionary का input बन सकता है, पर color
  object (oklch components) और resolver दोनों पर tool support uneven
  है — flat per-mode files ही आज का भरोसा हैं (हम देते हैं ✅).
- Pipeline सलाह: engine → DTCG (canonical) → Style Dictionary (user के
  platform outputs) — हम हर platform का adapter ख़ुद न बनायें;
  CSS/Tailwind/MUI/dataviz हमारे native रहें, बाक़ी SD पर छोड़ो.
  Custom transform एक लगेगा: oklch color object → platform value.
- `outputReferences: true` से CSS में `var()` reference बचेगा — semantic
  alias var strategy (§4.4) के साथ यही चाहिए.
- Config example §5.8 में है (JSON, parse-valid). ध्यान: SD config
  असल में JS/JSON5 भी होता है; JSON form सबसे portable है.

### 4.8 Versioning / breaking-change rules

Token API है — नाम बदलना breaking है, value बदलना भी हो सकता है.

| Change | Semver | वजह |
|---|---|---|
| नया token जोड़ा | minor | पुराना code चलता रहेगा |
| Token का नाम बदला / हटाया | **major** | Consumer का code टूटेगा |
| Semantic alias का target बदला (मतलब वही) | minor, changelog में ΔE के साथ | दिखेगा अलग, मतलब वही |
| Primitive value shift ΔEOK ≤0.02 | patch | JND order, कोई नहीं देखेगा |
| Primitive value shift ΔEOK >0.05 | minor + visual changelog | Brand रंग बदला महसूस होगा |
| Step का job बदला (step-9 अब solid नहीं) | **major** | हर जगह मतलब बदल गया |
| Mode जोड़ा (नया theme) | minor | |
| Default mode बदला | **major** | |
| Export file का नाम/shape बदला | **major** | Build script टूटेगी |

- हर export में `version` field रखो (plain JSON में ग़ायब है D26;
  DTCG में `$extensions` में अपना version डालो, resolver `version` schema
  का है, system का नहीं — दोनों अलग रखो).
- Deprecation: पहले `$deprecated: "use color.text instead"` के साथ
  एक minor cycle रखो, फिर major में हटाओ. CSS में पुराना var नये का
  alias बनकर रहे (`--old: var(--new)`).
- Diff report (`diffSystems`) को semantic + chart + alias target तक
  बढ़ाओ (D27) — वही changelog का source बने, हाथ से लिखा changelog
  झूठ बोलता है.
- Golden files: हर adapter का snapshot test; snapshot बदले तो diff
  review लाज़मी — चुप-चाप accept नहीं.

### 4.9 Governance

- **एक canonical token list** (नाम + मतलब + layer) एक file में; adapter
  उसी से बने, अपना नाम invent न करे. नया token = list में पहले,
  फिर adapters में.
- **Pair contracts:** हर semantic token के साथ लिखो किस bg पर चलेगा
  और min contrast कितना (text 4.5, large/icon/border 3, chart mark 3).
  Token अकेला pass/fail नहीं होता, pair होता है.
- **नाम review:** grammar (§4.2) से बाहर नाम reject; मतलब वाला नाम
  रखो, look वाला नहीं (`brand` हाँ, `blue` semantic में नहीं).
- **Ownership:** primitive solver का, semantic design का, component
  component-owner का. Semantic target बदलना design review से गुज़रे.
- **Honesty label हर export में** (अभी है ✅) — mapping को native मत
  बोलो, loss report दो (Figma वाला तरीक़ा सब पर लगाओ: जो गिरा, लिखो).
- **Accessibility gate release पर:** CVD diagnostics fail (ΔE<0.04) हो
  तो release note में लिखो या fix करो — छुपाना मना है.

---

## 5. हर export का छोटा example (parse-valid)

नीचे के सारे JSON blocks `node JSON.parse` से validate hue हैं —
result §5.10 में. CSS/Tailwind blocks JSON नहीं हैं, उनपर parse लागू
नहीं. Values seed `#2563eb` वाले measured export से ली गयी हैं जहाँ
मुमकिन था.

### 5.1 CSS variables

```css
:root {
  color-scheme: light;
  --color-primary-9: oklch(0.5350 0.1900 262.88);
  --color-primary-on-solid: #f8fcff;
  --color-brand: var(--color-primary-9);
  --color-text: oklch(0.3200 0.0200 262.88);
  --color-background: oklch(0.9850 0.0050 262.88);
  --color-chart-1: oklch(0.5800 0.1700 262.88);
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --color-primary-9: oklch(0.5600 0.1900 262.88);
  --color-text: oklch(0.9000 0.0150 262.88);
  --color-background: oklch(0.1200 0.0100 262.88);
}
@media (forced-colors: active) {
  :root {
    --color-background: Canvas;
    --color-text: CanvasText;
    --color-brand: ButtonFace;
    --color-chart-1: Highlight;
  }
}
```

### 5.2 Tailwind v4

```css
@import "tailwindcss";
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));
@theme {
  --color-primary-9: oklch(0.5350 0.1900 262.88);
  --color-brand: oklch(0.5350 0.1900 262.88);
  --color-surface: oklch(0.9850 0.0050 262.88);
  --color-chart-1: oklch(0.5800 0.1700 262.88);
}
:root[data-theme="dark"] {
  --color-primary-9: oklch(0.5600 0.1900 262.88);
  --color-brand: oklch(0.5600 0.1900 262.88);
  --color-surface: oklch(0.1600 0.0120 262.88);
  --color-chart-1: oklch(0.7200 0.1276 262.88);
}
```

### 5.3 MUI colors.json (सुधरा हुआ रूप — alpha + opacity के साथ)

```json
{
  "light": {
    "palette": {
      "mode": "light",
      "primary": { "main": "#2762e2", "light": "#5b84e8", "dark": "#1855dc", "contrastText": "#ffffff" },
      "error": { "main": "#ef3231", "light": "#f56a63", "dark": "#c81e1e", "contrastText": "#100706" },
      "grey": { "50": "#f9fcff", "100": "#f1f6fb", "500": "#828991", "900": "#32363a", "A100": "#eef4ff", "A200": "#dbe7ff", "A400": "#8aa8e8", "A700": "#616972" },
      "text": { "primary": "rgba(20, 24, 31, 0.87)", "secondary": "rgba(20, 24, 31, 0.6)", "disabled": "rgba(20, 24, 31, 0.38)" },
      "background": { "default": "#f9fcff", "paper": "#ffffff" },
      "divider": "rgba(20, 24, 31, 0.12)",
      "action": {
        "active": "rgba(20, 24, 31, 0.54)", "hover": "rgba(20, 24, 31, 0.04)", "hoverOpacity": 0.04,
        "selected": "rgba(20, 24, 31, 0.08)", "selectedOpacity": 0.08,
        "disabled": "rgba(20, 24, 31, 0.26)", "disabledBackground": "rgba(20, 24, 31, 0.12)", "disabledOpacity": 0.38,
        "focus": "rgba(20, 24, 31, 0.12)", "focusOpacity": 0.12, "activatedOpacity": 0.12
      },
      "common": { "black": "#000000", "white": "#ffffff" },
      "contrastThreshold": 4.5,
      "tonalOffset": 0.2
    }
  }
}
```

### 5.4 DTCG primitive + semantic alias

```json
{
  "color": {
    "$type": "color",
    "primary": {
      "9": { "$value": { "colorSpace": "oklch", "components": [0.535, 0.19, 262.88], "alpha": 1, "hex": "#2762e2" } },
      "on-solid": { "$value": { "colorSpace": "srgb", "components": [0.973, 0.988, 1], "alpha": 1, "hex": "#f8fcff" } }
    },
    "neutral": {
      "1": { "$value": { "colorSpace": "oklch", "components": [0.985, 0.005, 262.88], "hex": "#f9fcff" } },
      "12": { "$value": { "colorSpace": "oklch", "components": [0.32, 0.02, 262.88], "hex": "#32363a" } }
    },
    "semantic": {
      "background": { "$value": "{color.neutral.1}", "$description": "Page background" },
      "text": { "$value": "{color.neutral.12}" },
      "brand": { "$value": "{color.primary.9}" },
      "on-brand": { "$value": "{color.primary.on-solid}" }
    }
  }
}
```

### 5.5 DTCG resolver

```json
{
  "$schema": "https://www.designtokens.org/schemas/2025.10/resolver.json",
  "name": "color-system-engine",
  "version": "2025.10",
  "description": "System version 0.1.0; schema version is the version field above.",
  "sets": {
    "core": { "sources": [{ "$ref": "tokens/semantic.tokens.json" }] }
  },
  "modifiers": {
    "theme": {
      "contexts": {
        "light": [{ "$ref": "tokens/primitives.light.tokens.json" }],
        "dark": [{ "$ref": "tokens/primitives.dark.tokens.json" }],
        "light-high-contrast": [{ "$ref": "tokens/primitives.light-high-contrast.tokens.json" }],
        "dark-high-contrast": [{ "$ref": "tokens/primitives.dark-high-contrast.tokens.json" }]
      },
      "default": "light"
    }
  },
  "resolutionOrder": [{ "$ref": "#/sets/core" }, { "$ref": "#/modifiers/theme" }]
}
```

### 5.6 Semantic JSON (flat, एक mode)

```json
{
  "mode": "light",
  "version": "0.1.0",
  "semantic": {
    "background": "#f9fcff", "surface": "#f1f6fb", "text": "#32363a",
    "textMuted": "#5d636a", "border": "#c9d1d9", "brand": "#2762e2",
    "brandHover": "#1855dc", "onBrand": "#f8fcff",
    "success": "#0e9f4a", "warning": "#ad7c0b", "danger": "#ef3231", "info": "#0e95b2"
  },
  "pairs": [
    { "fg": "text", "bg": "background", "minContrast": 4.5 },
    { "fg": "onBrand", "bg": "brand", "minContrast": 4.5 }
  ]
}
```

### 5.7 Plain system JSON (छोटा रूप — version के साथ)

```json
{
  "version": "0.1.0",
  "config": { "seed": "#2563eb", "harmony": "analogous", "gamut": "srgb" },
  "modes": {
    "light": {
      "primary": [
        { "step": 9, "role": "solid", "oklch": { "l": 0.535, "c": 0.19, "h": 262.88 }, "hex": "#2762e2", "inSrgb": true, "inDisplayP3": true, "onHex": "#f8fcff" }
      ]
    }
  },
  "meta": { "categorical": { "light": { "separation": { "minCvdDeltaE": 0.0603, "threshold": 0.07, "passes": false } } } }
}
```

### 5.8 Style Dictionary config + dataviz JSON

```json
{
  "source": ["tokens/primitives.light.tokens.json", "tokens/semantic.tokens.json"],
  "platforms": {
    "css": {
      "transformGroup": "css",
      "buildPath": "dist/",
      "files": [
        { "destination": "tokens.css", "format": "css/variables", "options": { "outputReferences": true } }
      ]
    },
    "js": {
      "transformGroup": "js",
      "buildPath": "dist/",
      "files": [{ "destination": "tokens.js", "format": "javascript/es6" }]
    }
  }
}
```

```json
{
  "_honesty": "Example shape; separation numbers illustrative except minCvdDeltaE/passes measured for seed #2563eb light. Machado 2009 severity 1.0; tritan approximate.",
  "light": {
    "colors": [
      { "index": 1, "hex": "#4174dd", "oklch": { "l": 0.58, "c": 0.17, "h": 262.88 } },
      { "index": 2, "hex": "#9f3518", "oklch": { "l": 0.48, "c": 0.1458, "h": 35.66 } }
    ],
    "separation": {
      "minDeltaE": 0.118, "minCvdDeltaE": 0.0603,
      "byCvd": { "protan": 0.082, "deutan": 0.0603, "tritan": 0.091 },
      "threshold": 0.07, "passes": false
    }
  }
}
```

### 5.9 बाक़ी mapping exports — एक-एक line का सच

| Export | Shape | Verdict |
|---|---|---|
| Material | `schemes.{mode}.{role}: hex` | Partially सही — D20 direction ग़लती, state layer alpha नहीं |
| Fluent | CSS vars `--colorNeutralForeground1` आदि | Partially — D21 duplicates/gaps |
| Primer | CSS vars `--fgColor-*` आदि | Partially — D23 pair ग़ायब |
| Atlassian | JSON `modes.{mode}.{"color.text": hex}` | Partially — D22 chart ग़ायब |
| Apple | `.colorset/Contents.json` appearances के साथ | Partially — D24, Xcode compile verify UNKNOWN |
| Compose | `Color(0xFFRRGGBB)` objects per mode | Partially — D24 semantic नहीं |
| Figma | variables-shaped JSON + lossReport | Partially — D25; असल import DTCG से होगा |
| Diff | `diffSystems` report | Partially — D27 semantic invisible |

### 5.10 JSON parse validation result

- Engine के असल exports (seed `#2563eb`, 13 adapters, 30 files):
  हर `.json` file `JSON.parse` **OK** — mui colors.json, dtcg 4
  primitive + semantic + resolver, plain JSON, dataviz.json, material,
  atlassian, apple 11× Contents.json, figma-variables.json.
- इस document के JSON examples (§5.3–5.8): extraction script से हर
  ```json block `JSON.parse` — result checklist में दर्ज है.

---

## 6. Current exports — correct / partially / wrong + migration cost

| Export | Verdict | सबसे बड़ी बात | Migration cost |
|---|---|---|---|
| CSS | Partially correct | Semantic hex + हर mode में full duplication; alias-var strategy से आधी file | **Medium** — var नाम वही रहेंगे, value reference बनेगी; consumer को फ़र्क़ नहीं, snapshot बदलेगा |
| Tailwind | Partially correct (एक bug के साथ) | `@custom-variant` ग़ायब (D18) | **छोटा** — एक line जोड़ो; user का `dark:` अब data-theme follow करेगा (behavior change, note लिखो) |
| MUI | Partially correct | light tonal नहीं, alpha/opacity ग़ायब, paper उलटा (D15–D17) | **Medium** — values बदलेंगे (visual), shape वही; alpha values MUI components में सही composite होंगी |
| DTCG + resolver | Correct shape, partial content | Semantic 16 ही है, chart/component नहीं (D13) | **छोटा-medium** — token जोड़ना minor है; नाम canonical list से मिलाओ |
| Plain JSON | Partially correct | version field नहीं (D26) | **छोटा** — field जोड़ो, minor |
| Dataviz | Partially correct | passes=false छुपा है CSS में; sequential/diverging नहीं; HC नहीं | **medium-बड़ा** — नये palette types नया काम है; warning जोड़ना छोटा |
| Material/Fluent/Primer/Atlassian | Partially (mapping label सही) | D20–D23 gaps | **छोटा** हर एक — mapping table सुधारना है |
| Apple/Compose/Figma | Partially | D24–D25 आधा system | **Medium** — semantic layer जोड़ना |
| Categorical generator | n≤7 correct, n=8 किनारा, n≥10 wrong दावा | Default 8 fail हो सकता है | **छोटा** — default 7, pool बड़ा, contrast filter |
| Semantic CVD | Wrong अगर "safe" बोला जाये; warning के साथ ईमानदार | warning–danger deutan 0.010 | **बड़ा** — solver में lightness ladder, सारे solids के L बदलेंगे, contrast contracts दोबारा solve, visual change हर जगह. पर यही असल fix है |

Migration का order: पहले छोटे (Tailwind variant, JSON version,
dataviz warning, categorical default 7), फिर medium (CSS alias-var,
MUI alpha/tonal, DTCG semantic पूरा), आख़िर में बड़ा (semantic lightness
ladder + sequential/diverging). बड़ा वाला एक ही round में करो, आधा-आधा
नहीं — solids के L बदलते ही सारे snapshot बदलेंगे, एक बार review
करके ख़त्म करो.

---

**Checklist (Section 9):** [x] DTCG/resolver exact schema [x] MUI/Tailwind/CSS [x] 7/7 JSON examples parse-valid

---

## 10. Print / P3 / HDR / future — adopt now / wait / never

## 2. Phase 9 — Print, P3, HDR, Future CSS

### 2.1 CMYK truth — naive formula vs ICC

**Naive formula** (spec §4.6): `K = 1 − max(R,G,B)`,
`C = (1 − R − K)/(1 − K)` आदि। ये सिर्फ़ गणित है, print नहीं:

- इसमें paper नहीं है, ink नहीं है, dot gain (ink फैलना) नहीं है —
  PSO Coated v3 में tone value increase ~16%, uncoated ~22% होता है,
  यानी वही tint uncoated paper पर भारी छपेगा
  (https://redbison.dev/blog/cmyk-vs-rgb-for-print).
- Black generation (gray का कितना हिस्सा CMY से K में जाएगा — GCR/UCR)
  इसमें तय ही नहीं होता, जबकि असली separation का सबसे बड़ा फैसला यही है।
- Total ink 400% तक जा सकता है, जो press पर सूखेगा ही नहीं (§2.1.2).
- Out-of-gamut रंगों के लिए कोई नियम नहीं; ICC में यही काम rendering intent करता है।

**ICC path ही असली path है:** OKLCH → XYZ/Lab (PCS — Profile Connection
Space) → ICC output profile (press + paper की measured characterization,
जैसे FOGRA51 के 1,617 measured patches) → CMYK. ICC चार rendering intents
define करता है — perceptual, media-relative colorimetric, ICC-absolute
colorimetric, saturation; colorimetric intents in-gamut रंग exact रखते हैं,
out-of-gamut का mapping profile पर छोड़ते हैं
(http://www.color.org/specification/ICC1v43_2010-12.pdf,
https://www.color.org/iccmax/connection2/). UI/brand रंगों के लिए सही
default **relative colorimetric + black point compensation** है; perceptual
photos के लिए है, saturation charts/graphics के लिए — brand token के लिए
दोनों गलत हैं क्योंकि hue/lightness accuracy छोड़ देते हैं।

#### 2.1.1 Rich black

- सिर्फ़ `K100` बड़ा solid area में धूसर (grey-ish) दिखता है क्योंकि एक ink
  पूरी तरह opaque नहीं होती। **Rich black** = K100 के नीचे CMY की परत,
  आम recipe ~C60 M40 Y40 K100 (कुल 240%) — पर सही recipe press/paper पर
  निर्भर है, printer से पूछना ही नियम है
  (https://abljobs.com/knowledge/viscom/print-production-and-prepress/).
- **छोटा text हमेशा सिर्फ़ K100** — rich black text में registration
  (plates का हल्का misalignment) रंगीन किनारे बना देता है।
- `C100 M100 Y100 K100` (400%, "registration black") सिर्फ़ crop/registration
  marks के लिए है; किसी design element में ये defect है।
- Engine के लिए मतलब: अगर कभी print adapter बने, तो neutral-12/text tokens
  K-only, बड़े surface solids rich-black recipe (profile से derived, hardcode
  नहीं), और ये फैसला token के role से होगा, रंग देखकर नहीं।

#### 2.1.2 Total ink limit (TAC / TIL)

TAC = किसी point पर C+M+Y+K का योग। हर printing condition की ceiling होती
है और वो ICC profile के अंदर separation के समय लगती है
(https://ctppress.com/blog/total-ink-coverage/,
https://browserbasedtools.com/how-to/check-total-ink-coverage):

| Printing condition | Profile | TAC limit |
|---|---|---|
| Premium coated, Europe | PSO Coated v3 (FOGRA51) | 300% |
| Uncoated, Europe | PSO Uncoated v3 (FOGRA52) | 300% |
| Coated commercial, US | GRACoL 2013 (CRPC6) | 320% |
| US magazines | SWOP 2013 (CRPC5) | 300% |
| Newsprint, US | SNAP 2007 | 240% |
| Coldset newspaper | WAN-IFRAnewspaper26v5 | 220% |

ध्यान: एक ही condition के दो profile files की ceiling अलग हो सकती है
(FOGRA39 के 300/260 variants) — इसलिए "CMYK value" बिना profile नाम के
अर्थहीन है, और engine कभी bare CMYK number export नहीं करेगा।

#### 2.1.3 Print adapter का design (future, अभी नहीं)

1. Optional adapter, core/solver से बाहर; user अपना ICC profile देगा
   (profile bundle करना license का सवाल है — UNKNOWN, §5).
2. Input: system + profile + intent (default relative colorimetric + BPC).
3. Output: CMYK tokens **profile नाम के साथ**, हर token पर soft-proof
   ΔE00 (माँगा गया रंग vs छपने वाला रंग) और out-of-gamut badge —
   बिल्कुल P3 badge जैसी ईमानदारी।
4. TAC check हर token पर; limit से ऊपर = diagnostic, चुपचाप clip नहीं।
5. Pantone: licensed library के बिना nearest-match claim कभी नहीं (spec सही है)।

### 2.2 Display P3 authoring strategy

तथ्य: Display-P3 = P3 primaries + D65 + sRGB transfer curve; DCI-P3 (cinema)
अलग white/gamma है — spec §9.2 सही है। P3 sRGB का superset है, extra जगह
खासकर green/red में है। CSS में `color(display-p3 r g b)` और
`@media (color-gamut: p3)` — color-gamut के तीन values हैं srgb/p3/rec2020,
और सही pattern है: पहले sRGB fallback, फिर `@supports` + `@media` के अंदर
P3 enhancement (https://www.dean.engineer/posts/designing-beyond-srgb/,
https://svgees.us/Escape-sRGB/).

**Strategy (फैसला):**

1. **Default authoring target sRGB रहेगा।** ज़्यादातर screens, सारे
   screenshots, Figma/MUI/Tailwind exports — सब sRGB दुनिया है। P3 default
   करने से हर export में gamut-mapping का झंझट और "मेरे screen पर अलग दिखा"
   वाली शिकायतें आएँगी।
2. **P3 सिर्फ़ enhancement layer है:** solid/accent steps (9–10) जहाँ extra
   chroma सच में दिखता है, वहाँ P3 value extra token के रूप में; text/border/
   surface steps sRGB ही रहें — वहाँ chroma कम है, P3 से कुछ नहीं मिलता,
   पर contrast risk बढ़ता है।
3. **Contrast का नियम:** pair contract **sRGB-rendered value पर pass** होना
   चाहिए (worst case), और P3-rendered पर भी report होना चाहिए। सिर्फ़ P3
   पर pass = sRGB user के लिए fail — ये gate कभी relax नहीं होगा।
4. **Dual export pattern:** CSS adapter में पहले hex/oklch fallback, फिर
   `@media (color-gamut: p3)` block में `color(display-p3 …)`। एक ही token,
   दो values, browser चुनता है।
5. **Gamut-mapping target selection:** mapping हमेशा **destination gamut**
   की तरफ होता है, authoring gamut की तरफ नहीं। CSS Color 4 algorithm
   OKLCH में L/H hold करके chroma घटाता है, ΔEOK JND 0.02 के साथ — हमारा
   `gamutMap` यही करता है (EPSILON 0.0001, §3.3)। Target चुनने का नियम:
   hex चाहिए → sRGB target; P3 token चाहिए → P3 target; print → ICC intent
   (§2.1), CSS gamut mapping print पर लागू नहीं होता।
6. पहले §1.3 का cusp bug ठीक हो, तभी P3 mode का कोई दावा — वरना P3 mode
   नाम का है, ramp sRGB cusp से बनी है।

### 2.3 HDR / wide-gamut UI future

- HDR = luminance range (peak brightness) + wide gamut, दो अलग चीज़ें हैं।
  PQ (ST 2084) absolute luminance 0–10,000 cd/m² encode करता है, HLG relative
  है; Rec.2020 container है, mastering अक्सर P3-D65 volume में होती है।
- Web पर स्थिति: CSS Color HDR Module Level 1 **Working Draft** है
  (https://drafts.csswg.org/css-color-hdr/,
  https://www.w3.org/TR/2024/WD-css-color-hdr-1-20241217/). इसमें
  `dynamic-range-limit` property है — पर keywords draft के अंदर बदल चुके
  हैं: पुराने draft में `standard | high | constrained-high`, नए में
  `standard | no-limit | constrained`। यही सबूत है कि ये stable contract
  नहीं है। HDR reference white 203 cd/m² (BT.2408) draft में anchor है।
  `@media (dynamic-range: high)` से HDR-capable display detect होता है।
- **UI tokens के लिए मतलब साफ़ है:** हमारे tokens SDR हैं और SDR रहेंगे।
  HDR display पर browser/OS उन्हें reference white के आसपास tone-map करेगा —
  ये सही व्यवहार है; UI का white "media white" ही होना चाहिए, peak white नहीं।
  अगर कभी HDR asset (photo/video) studio में दिखे, तो वहाँ
  `dynamic-range-limit: constrained` जैसा guard लगेगा ताकि HDR image UI को
  फीका न दिखाए — पर token values HDR नहीं होंगी।
- **Adopt now:** कुछ नहीं, सिवाय ईमानदार doc के। **Wait:** HDR module का
  CR होना। **Never:** "HDR-ready tokens" जैसा marketing claim, PQ/Rec.2020
  token export बिना असली use-case के।

### 2.4 CSS Color 5 — feature-by-feature status (2026)

Spec: W3C **Working Draft** (https://drafts.csswg.org/css-color-5/,
https://www.w3.org/TR/2026/WD-css-color-5-20261203/). Draft होना और
browser में ship होना दो अलग बातें हैं — नीचे दोनों अलग-अलग लिखे हैं।
Browser versions secondary source से हैं
(https://auricartisan.com/css-color/ — MDN browser-compat-data पर आधारित
बताया गया है); publish से पहले MDN/caniuse से re-verify करना होगा (UNKNOWN, §5)।

| Feature | Spec status | Browser support (secondary) | फैसला |
|---|---|---|---|
| `color-mix()` | Color 5 WD | Chrome 111, Firefox 113, Safari 16.2 — widely available | **Adopt now** — studio में `@supports` के साथ पहले से है; CSS adapter में fallback value के साथ दे सकते हैं |
| Relative color `oklch(from …)` | Color 5 WD | Chrome 125, Firefox 128, Safari 18 | **Adopt with fallback** — hover/alpha derivation के लिए अच्छा, पर token की असली value हमेशा static fallback पहले |
| `light-dark()` | Color 5 WD | Chrome 123, Firefox 120, Safari 17.5 | **Adopt with fallback** — CSS adapter का optional output; हमारा mode system इससे बड़ा है (HC modes), इसलिए replacement नहीं, सिर्फ़ export सुविधा |
| `contrast-color()` | Color 5 WD (बाद में जुड़ा) | Chrome 147, Firefox 146, Safari 26 (secondary, verify pending) | **Wait** — सिर्फ़ black/white चुनता है, हमारा on-solid solver tinted रंग + measured ratio देता है; ये हमसे कमज़ोर है, core claim कभी नहीं |
| `device-cmyk()` | Color 5 WD | कोई browser ship नहीं (ज्ञात) | **Never (core में)** — spec खुद कहता है इसका कोई colorimetric basis नहीं; uncalibrated CMYK वही naive गलती है जो §2.1 में मना है |
| `@color-profile` (ICC in CSS) | Color 5 WD | ship नहीं | **Wait** — print path (§2.1.3) का future दरवाज़ा यही है; CR + browser ship के बाद ही |
| `alpha()` / multi-color `color-mix()` | Color 5 WD, बदल रहा है | आंशिक (Firefox/Safari आगे, Chrome पीछे — secondary) | **Wait** — syntax अभी हिल रहा है |

**Migration path:** engine का math हमेशा Color 4 पर खड़ा रहेगा (OKLCH,
gamut mapping, ΔEOK)। Color 5 features सिर्फ़ **export layer** में आएँगे,
हमेशा static fallback value पहले, enhancement बाद में — ताकि पुराना browser
fallback उठाए और नया enhancement। कोई token ऐसा नहीं होगा जिसकी इकलौती
value Color 5 function हो। यही नियम studio CSS में पहले से follow हो रहा है।

---

**Checklist (Section 10):** [x] CMYK सच [x] P3 strategy [x] HDR draft स्थिति [x] CSS Color 5 feature table

---

## 11. Engine + test contracts + structure (monorepo?) verdict

## 3. Phase 10 — Engine design + test contracts

### 3.1 Canonical color object

आज: `Oklch { l, c, h, alpha? }` plain interface, साथ में `Oklab, Rgb,
LinearRgb, Xyz, Lab, Lch, DisplayP3, LinearDisplayP3` — सब plain objects,
कोई class नहीं। **यही सही design है, बदलना नहीं है:**

- Plain object = normal frontend dev तुरंत समझता है, JSON में सीधा जाता है,
  tree-shaking आसान, कोई `new Color()` का झंझट नहीं। Class-based design
  (Color.js जैसा) बड़े API के लिए अच्छा है, हमारे fixed pipeline के लिए बोझ है।
- एक कमी: type देखकर पता नहीं चलता object किस space का है — `{l,c,h}` OKLCH
  भी हो सकता है, LCH भी। आज function नाम ये बताता है (`oklchToHex`), जो
  काफ़ी है। अगर कभी generic `convert(color, space)` API बने, तो सिर्फ़ उस
  boundary पर discriminated union `{ space:'oklch', l, c, h }` लाना —
  internal pipeline plain ही रहे, वरना हर जगह tag check का खर्च और complexity।
- **Achromatic hue की समस्या:** `c ≈ 0` पर hue अर्थहीन है, आज `h: 0` रखा जाता
  है। CSS में इसके लिए `none` (powerless component) है। हमारा नियम document
  होना चाहिए: chroma threshold से नीचे hue को "याद" नहीं रखा जाएगा, और
  interpolation में achromatic रंग का hue दूसरे रंग से आएगा — वरना grey से
  रंग की तरफ gradient लाल घूमकर जाएगा।
- Alpha: `alpha?: number` (default 1) सही है; हर conversion में alpha
  preserve होना test से बंधा रहे।

### 3.2 Conversion graph

Hub-and-spoke design सही है: OKLCH ↔ OKLab ↔ linear sRGB / XYZ, और XYZ से
Lab/LCH (D50, Bradford adaptation), linear P3। हर space से हर space का direct
formula लिखना N² गलती की जगह है; hub से रास्ता एक ही है, test भी एक जगह।

नियम जो document + test में बंधे रहें:
1. Gamma-encoded और linear values कभी एक ही type में mix नहीं — आज
   `Rgb` vs `LinearRgb`, `DisplayP3` vs `LinearDisplayP3` अलग हैं, सही है।
2. White point हर type के comment में है (XYZ D65, Lab/LCH D50) — सही है,
   क्योंकि D50/D65 mix करना सबसे आम silent bug है।
3. Round-trip tolerance: hex → OKLCH → hex पर ΔEOK ~0 (quantization छोड़कर);
   OKLCH → XYZ → Lab → XYZ → OKLCH पर relative error < 1e-6 जैसा bound
   golden test में लिखा हो (§3.6)।

### 3.3 Solver bounds / iteration counts — हमारे numbers की जाँच

| जगह | आज का bound | जाँच |
|---|---|---|
| Gamut mapping binary search | `EPSILON = 0.0001`, JND 0.02 | Chroma range ≤ ~0.5, इसलिए ≤ 13 iterations। सही bound है, infinite loop असंभव। |
| `maxChroma` binary search | fixed 40 iterations, range 0–0.5 | 40 ज़रूरत से ज़्यादा है (0.5/2⁴⁰ ≈ 5e-13; 24 iterations में ही 3e-8 मिल जाता)। नुकसान सिर्फ़ speed का है, correctness का नहीं — पर cusp scan में यही सबसे भारी हिस्सा है (नीचे)। 24 करना safe optimization है, पर बिना profile के छेड़ना नहीं। |
| Cusp scan `findCusp` | L 0.02→0.98 step 0.01 (97 points) + refine step 0.002 (~11 points), हर point पर `maxChroma` | एक uncached hue ≈ 108 × 40 ≈ 4,320 gamut checks। Cache (rounded hue) इसे amortize करता है। पर cusp हमेशा sRGB है — §1.3 bug। |
| Contrast repair `repairLightness` | L step 0.002, दोनों दिशाओं में, bound `[lo,hi]` के अंदर; goal = target + 0.04 margin | Worst case ~500 steps × backgrounds × rendered contrast (हर बार gamut mapping)। **यही build के 32 ms का सबसे बड़ा हिस्सा होने की संभावना है।** Binary search यहाँ सीधा नहीं चलेगा क्योंकि chroma bell/cap की वजह से contrast-vs-L strictly monotonic नहीं है — scan ही सही approach है, पर coarse-then-refine (0.01 → 0.002) से ~5× तेज़ हो सकता है। Margin 0.04 hex quantization को absorb करता है — सही सोच है। |
| On-solid `onSolidColor` | ≤ 60 iterations, L step 0.01, chroma ×0.7 | Bound ठीक है; L clamp पर पहुँचने के बाद बाकी iterations बेकार घूमते हैं पर bounded हैं। Pure black/white में से एक हमेशा ≥ ~4.58 देता है, इसलिए ये हमेशा succeed करता है — गणित सही है। |
| Fix verification (validator) | हर fix patch पर पूरा rebuild + revalidate, patch-JSON cache के साथ | Design मज़बूत है (§3.5), पर cost असली है: हर unique patch ≈ एक build+validate (~66–84 ms)। Diagnostics ज़्यादा हों तो validate धीमा होगा — candidate fixes की संख्या पर cap और ranking चाहिए। |

सिद्धांत जो हर जगह दिखता है और सही है: **हर loop bounded है, कोई
"जब तक pass न हो" वाला unbounded while नहीं है।** यही determinism और
performance दोनों की गारंटी है।

### 3.4 Caching, determinism, seeded random, lock/pin invariance

- **Caches:** `cuspCache` (key = rounded hue, अधिकतम 360 entries — bounded
  अपने आप), `maxChromaCache` (key `l|h|gamut` rounded, 20,000 से ऊपर
  पूरा clear), `categoricalCache`, validator का fix-patch cache।
  दो ध्यान देने वाली बातें: (1) `maxChromaCache` का clear-all thrash कर
  सकता है — 20,001वीं entry पर सब उड़ जाता है; LRU या सिर्फ़ size cap
  बेहतर होगा, पर पहले measure करो कि hit-rate सच में गिरता है या नहीं।
  (2) Key rounding (L 3 decimal, H 1 decimal) का मतलब है cap थोड़े अलग
  L/H का हो सकता है — solver का `× 0.98` safety factor इसे absorb करता है,
  पर ये बात code comment में लिखी होनी चाहिए, वरना कल कोई 0.98 हटाकर
  "optimization" कर देगा और badge झूठ बोलने लगेगा।
- **Determinism:** `mulberry32` (32-bit state, period 2³²) + FNV-1a
  `hashSeed` — दोनों documented, platform-independent। Code में
  `Math.random` सिर्फ़ एक जगह है: `randomConfig()` बिना code के बुलाने पर
  seed-string बनाना — और लौटाया गया reproduce code उसी config को exact
  reproduce करता है। ये design सही है, बस doc में साफ़ लिखा हो:
  "बिना code के randomConfig जानबूझकर non-deterministic है; code के साथ
  हमेशा deterministic।" `Date.now` engine में कहीं नहीं — सही।
- Float determinism की सीमा: JS numbers IEEE-754 हैं, पर `Math.pow/cbrt`
  जैसे functions का आखिरी bit engine-to-engine बदल सकता है। इसलिए golden
  tests tolerance के साथ हों (§3.6), और hex quantization के किनारे वाले
  रंगों पर contrast margin (0.04) ही असली सुरक्षा है।
- **Lock/pin invariance:** pins कभी move नहीं होते, pin contract तोड़े तो
  validator report करता है — सही बँटवारा है (solver चुपचाप pin नहीं बदलता,
  validator चुपचाप pass नहीं करता)। Property test (e) 50 sampled systems
  पर यही जाँचता है। कमी: lock invariance सिर्फ़ sampled subset पर है,
  हर seed पर नहीं — सस्ता check है, पूरे sweep में डालना चाहिए।

### 3.5 Diagnostics / fix solver design

आज का design अच्छा है और यही हमारी पहचान बन सकती है: हर diagnostic के साथ
metric vs threshold, और fix patch **rebuild करके verify** किया जाता है —
जो patch fail बढ़ाए या अपना diagnostic clear न करे, वो withdraw होकर
honest "no automatic fix" बन जाता है। ज़्यादातर tools सलाह देते हैं,
जाँचते नहीं; हम जाँचते हैं।

आगे के नियम:
1. Fix ranking = smallest change पहले (hue shift < chroma cut < seed change),
   और हर fix के साथ "क्या बदलेगा" की एक line।
2. एक diagnostic पर अधिकतम 2–3 candidate patches try हों (cost §3.3),
   बाकी "manual" कहकर छोड़ो — झूठी उम्मीद से ईमानदार no-fix बेहतर है।
3. Fix कभी lock/pin नहीं तोड़ेगा — आज `respectLocks` यही करता है, test से बंधा रहे।
4. Gate-fail proof हमेशा रहे: जानबूझकर तोड़ा system fail होना चाहिए,
   CLI exit 1, pin हटाते ही pass (spec §10.3 — सही contract है)।

### 3.6 Self-test sweep, property tests, golden values, tolerances

आज: 1,000 seeds/PR (master seed `0xc0ffee`, deterministic), nightly
`CSE_PROPERTY_SEEDS=10000` का रास्ता मौजूद। Properties (a)–(e): monotonic L,
zero gate fail, badge truth (ΔEOK ≤ 0.02), seed round-trip, lock/pin
invariance। ये सही set है। समस्याएँ और सुधार:

1. **Speed:** 1,000 seeds = 102 s, पूरी suite 106 s। PR पर हर बार 106 s
   एक-founder project में धीरे-धीरे test चलाना ही छुड़वा देगा। विकल्प:
   PR पर 200 seeds (~20 s) + nightly 10,000 (~17 min extrapolated —
   parallel shards में बाँटना होगा, vitest workers/seed-range split),
   या repair-scan optimization (§3.3) से sweep ही तेज़ करो। Blueprint का
   "1,000/PR, 10,000/nightly" तभी सच होगा जब sweep ~5× तेज़ हो या parallel हो।
2. **Golden values:** spec खुद मानता है vectors matrices से compute किए गए
   हैं, spec-text से literal transcribe pending है। जब तक transcribe न हो,
   "spec golden vectors" claim मना है — README में ये सच लिखा है, सही है।
   Transcribe list: CSS Color 4 examples (`#FF0000 → oklch(0.628 0.2577
   29.23)` जैसे), ΔE00 आए तो Sharma–Wu–Dalal data, CVD paper vectors।
3. **Tolerances table (एक जगह, document में):**

| Check | Tolerance | क्यों |
|---|---|---|
| Conversion round-trip (float) | ΔEOK < 1e-6 | सिर्फ़ float error |
| Hex round-trip | ΔEOK ≤ 0.02 (JND) | 8-bit quantization |
| Badge truth | inSrgb ⇒ rendered ΔEOK ≤ 0.02 | CSS JND |
| Contrast gate | rendered hex पर, target + 0 margin gate में; solver अंदर +0.04 | gate सच बोले, solver सुरक्षा रखे |
| Golden vectors | L ±0.001, C ±0.001, H ±0.1° | spec rounding |

4. Failure हमेशा seed + पूरा config छापे (आज होता है) — assertion कमज़ोर
   करके sweep green करना मना रहे।

### 3.7 Performance budget (numbers के साथ)

Measured (§1.2) से budget:

| काम | आज | Budget | फैसला |
|---|---|---|---|
| `buildSystem` | ~32 ms | ≤ 50 ms p95 | ठीक है; slider के लिए debounce 100–150 ms |
| build + validate | 66–84 ms | ≤ 100 ms, studio में lazy/debounced | Slider drag पर हर frame नहीं; रंग बदलने पर build तुरंत, validate debounce पर |
| Adapters (13) | ~10 ms | export click पर ही | ठीक है, पहले से compute मत करो |
| Property sweep 1,000 | 102 s | PR ≤ 30 s (200 seeds या parallel) | §3.6 |
| CLI check/build | build+validate+IO | < 1 s महसूस हो | ठीक है |

Studio के लिए असली नियम: **रंग बदलना instant महसूस हो** — build का 32 ms
एक frame से ज़्यादा है, इसलिए drag के दौरान हल्का preview (सिर्फ़ बदली
family) और छोड़ने पर पूरा build+validate, या Web Worker। ये studio का
काम है, engine का API नहीं बदलना चाहिए इसके लिए।

---

## 4. Monorepo question — Founder का सवाल, सीधा जवाब

### 4.1 पहले सबसे बड़ी गलतफ़हमी दूर करो

**Monorepo backend नहीं होता।** Monorepo सिर्फ़ इतना है: एक git repo के
अंदर कई packages/apps, एक साथ install/build। इसमें server नहीं होता,
database नहीं होता, API नहीं होती। हमारा पूरा code frontend/Node library
है — studio browser में चलता है, engine browser और Node दोनों में, CLI
terminal में। Structure बदलने से ये नहीं बदलेगा। सवाल सिर्फ़ इतना है:
**folders और packages कितने हों, ताकि normal frontend developer बिना
समझाए समझ जाए, और library publish भी हो सके।**

Founder criterion (binding): simple structure जो normal frontend dev तुरंत
समझे; जो complexity वो follow न कर सके, वो defect है। Simplicity top,
adoption second.

### 4.2 चार options, ईमानदारी से

**(a) आज का 6-part monorepo** — `packages/{core,solver,validator,adapters,cli}`
+ `apps/studio`, npm workspaces, 7 `package.json` (root समेत)।
Normal frontend dev के लिए: workspaces समझो, हर package का अलग build,
`@cse/*` imports कहाँ से आ रहे हैं ये खोजो, root scripts में
`build -w @cse/core && build -w @cse/solver && …` की chain पढ़ो। ये सब
सीखा जा सकता है, पर "तुरंत समझ आए" नहीं है। फ़ायदा सिर्फ़ तब मिलता जब हर
package अलग version पर अलग-अलग publish हो — जो हम कभी नहीं करेंगे, क्योंकि
सब एक ही engine के हिस्से हैं, एक साथ बदलते हैं, एक साथ release होंगे।
आज सब `0.1.0`, सब private, internal deps `"*"` — यानी अलग packages का
फ़ायदा शून्य, लागत पूरी।

**(b) Single frontend app, `src/engine` folders** — सब कुछ studio के अंदर।
सबसे simple दिखता है, पर library publish नहीं हो सकती: engine studio के
React code में घुल जाएगा, CLI का कोई घर नहीं, zero-dependency proof ख़त्म,
बड़ी company "inspired" होने के लिए library ही नहीं मिलेगी। Goal के खिलाफ़ है।
**Reject.**

**(c) CEO decision: lean 2-part** — `packages/engine` (zero-dep publishable
library, अंदर core/solver/validator/adapters folders + subpath exports,
CLI उसका `bin`) + `apps/studio`, साथ में `docs/`, `tests/`।
दिशा बिल्कुल सही है: publishable एक package, version एक, नाम एक।
पर normal frontend dev की आँख से देखो तो अभी भी `packages/` + `apps/` +
workspaces + 3 `package.json` हैं — "ये monorepo है" समझाना पड़ेगा,
`npm run dev -w @cse/studio` जैसा command अजीब लगेगा। Founder criterion
पर ये (a) से बेहतर है, पर आख़िरी simple नहीं है।

**(d) Research recommendation: single package, `lib/` + `src/`** —
root पर एक normal Vite React frontend project, जैसा हर frontend dev रोज़
बनाता है, बस एक extra folder `lib/` जिसमें engine है:

```
color-system-engine/
├── package.json          ← एक ही। name = library का नाम (TBD),
│                            exports = subpaths, bin = CLI, sideEffects: false,
│                            files: ["dist"], dependencies: {} (zero!),
│                            devDependencies = react, vite, typescript, vitest…
├── index.html            ← studio का entry (normal Vite)
├── vite.config.ts        ← studio build → dist-studio/
├── tsconfig.json         ← studio + tests (noEmit)
├── tsconfig.lib.json     ← lib build → dist/ (tsc, declaration)
├── vitest.config.ts
├── vercel.json           ← build: npm run build, output: dist-studio
├── lib/                  ← ★ publishable engine, zero dependency
│   ├── index.ts          ← main entry (solver + types re-export)
│   ├── core/             ← color math (आज का packages/core/src)
│   ├── solver/           ← system builder
│   ├── validator/        ← pair graph + diagnostics
│   ├── adapters/         ← 13 exporters
│   └── cli/              ← CLI main (bin यही बनेगा)
├── src/                  ← studio (आज का apps/studio/src, React)
│   ├── main.tsx
│   ├── App.tsx
│   └── …
├── tests/                ← integration + premium + property
└── docs/
```

Normal frontend dev को समझाना सिर्फ़ तीन line है:
**"`src/` website है, `lib/` library है जो npm पर जाएगी, `npm run dev`
से website चलती है।"** कोई workspace नहीं, कोई `-w` flag नहीं, एक
`node_modules`, एक lockfile। Scripts भी normal:
`dev` (vite), `build` (studio), `build:lib` (tsc), `test` (vitest),
`cli` (node dist/cli/main.js)।

Publish कैसे होगा, बिना studio घुसे:
- `exports`: `"."` → `dist/index.js`, `"./core"` → `dist/core/index.js`,
  `"./solver"`, `"./validator"`, `"./adapters"`, `"./package.json"` —
  subpath exports से consumer सिर्फ़ core ले सकता है, बाकी tree-shake होगा।
  `exports` map ही public API की सीमा है: जो list में नहीं, वो बाहर से
  import ही नहीं हो सकता (https://www.luis-ux.com/writing/package-json-is-a-product-surface,
  https://teispace.com/resources/blog/writing-enterprise-grade-npm-packages).
- `"sideEffects": false` — bundler को वादा कि import से कोई global नहीं
  बदलता; इसके बिना tree-shaking आधी-अधूरी रहती है
  (https://www.package-publishing.com/tree-shaking-bundle-optimization/optimizing-bundle-size-for-frontend-libraries/).
  हमारा engine सच में side-effect-free है (सिर्फ़ caches हैं, module load पर
  कुछ नहीं चलता), इसलिए ये वादा सच है।
- `"files": ["dist"]` — npm tarball में सिर्फ़ compiled library जाएगी;
  `src/` (studio), `tests/`, `docs/` publish नहीं होंगे।
- `dependencies: {}` — **पूरी library zero-dependency**, React
  `devDependencies` में है क्योंकि वो सिर्फ़ studio बनाने के काम आता है,
  library के consumer को React install नहीं होगा। यही सबसे मज़बूत proof है:
  एक `package.json` खोलो, dependencies खाली दिखती है।
- `bin: { "<cli-name>": "dist/cli/main.js" }` — CLI उसी package से,
  अलग package नहीं। Style Dictionary और Tailwind जैसे tools यही करते हैं:
  एक package, library + CLI साथ।
- Studio engine को कैसे import करे: package के अपने नाम से
  (`import { buildSystem } from '<name>/solver'`) — Node/Vite self-reference
  support करते हैं जब `exports` defined हो; dev में Vite alias `lib/` की तरफ
  point करेगा ताकि build का इंतज़ार न हो। इससे boundary बनी रहती है:
  studio भी वही public API use करता है जो बाहर वाला करेगा — अंदर के
  internal file में घुसना studio के लिए भी मना, और यही असली API test है।

### 4.3 बड़ी companies का evidence — वो क्या करते हैं

- **Radix:** Colors अलग single package है (`@radix-ui/colors` — CSS variables
  + JS, कोई monorepo झंझट consumer के लिए नहीं); Primitives monorepo है
  क्योंकि दर्जनों component packages हैं (pnpm workspace, `apps/`+`packages/`)
  (https://github.com/radix-ui/primitives). सीख: **component library =
  monorepo, color library = single package।** हम color library हैं।
- **Primer (GitHub):** tokens अलग repo/package `@primer/primitives` में,
  components `@primer/react` में — tokens को अलग रखना ही point है ताकि
  कोई भी tool बिना component library के tokens ले सके
  (https://github.com/primer/primitives). हमारा engine tokens से आगे है
  (solver+validator), पर सिद्धांत वही: एक साफ़ package, बाकी सब उससे अलग।
- **Spectrum (Adobe):** tokens `@adobe/spectrum-tokens` single package,
  components React Spectrum monorepo में। फिर वही pattern।
- **Material (Google):** color engine `@material/material-color-utilities`
  single package है; Material Web अलग है। Engine single, UI अलग।
- **Leonardo (Adobe):** contrast color engine single package
  `@adobe/leonardo-contrast-colors`, साथ में web tool। बिल्कुल हमारा आकार:
  engine library + studio website।

Pattern साफ़ है: **जिस चीज़ को हम बन रहे हैं (color engine library + tool),
उसके सारे बड़े उदाहरण single package + website हैं।** Monorepo उन teams का
औज़ार है जिनके पास दर्जनों independently-versioned component packages और
कई teams हैं। एक founder, एक engine, एक studio — monorepo वहाँ बोझ है,
शान नहीं। Turborepo/Nx की तो सवाल ही नहीं उठता: वो build caching कई
packages के लिए है; हमारे पास एक package होगा, `tsc` + `vite` काफ़ी है।

### 4.4 चारों options की तुलना (Founder criterion पहले)

| कसौटी | (a) 6-part monorepo | (b) src/engine | (c) CEO 2-part | (d) lib/ + src/ ★ |
|---|---|---|---|---|
| Normal frontend dev तुरंत समझे | नहीं — workspaces, 7 package.json | हाँ | आधा — monorepo समझाना पड़ेगा | **हाँ — normal Vite project + एक folder** |
| Publishable library | 5 packages, 5× publish बोझ | नहीं | हाँ, 1 package | **हाँ, 1 package** |
| Zero-dependency proof | सिर्फ़ core का | नहीं | पूरे engine का | **पूरे engine का, एक package.json में दिखता है** |
| CLI | अलग package | घर नहीं | bin | **bin** |
| Tree-shaking | package अलग = पक्का | n/a | subpath + sideEffects | **subpath + sideEffects (test से prove करना होगा)** |
| Versioning | 5 versions सँभालो | n/a | 1 | **1** |
| नाम/scope claim | scope + 5 नाम | n/a | 1 नाम | **1 नाम** |
| एक-founder maintenance | सबसे ज़्यादा | कम पर goal मरा | मध्यम | **सबसे कम** |
| बड़ी company जैसा pattern | component-library जैसा (गलत आकार) | नहीं | करीब | **Radix Colors / Leonardo / Material utilities जैसा exact** |

एक ईमानदार कमी (d) की: अलग packages में boundary compiler/package system
खुद enforce करता था; single package में boundary `exports` map + studio का
self-name import + एक lint नियम (lib के अंदर से `src/` import मना, studio
से lib के internal path import मना) से बनेगी। ये एक छोटा नियम है, और
बदले में पूरा structure normal हो जाता है — Founder criterion पर ये सौदा
सही है। दूसरी कमी: `dist/` (library) और `dist-studio/` (website) दो output
folders — नाम से साफ़ है, README में एक line लगेगी।

**Verdict: CEO का lean फैसला validate होता है दिशा में, पर research एक कदम
और simple जाता है — (d) single package `lib/` + `src/`।** अगर Founder/CEO
फिर भी (c) चुने तो वो भी ग़लत नहीं है; (a) पर रहना ही एकमात्र ग़लत विकल्प है,
और (b) goal मार देता है।

### 4.5 Migration cost — आज के 6-part से (d) तक

ये round restructure का नहीं है; ये सिर्फ़ लागत का हिसाब है ताकि फैसला
आँख खोलकर हो। काम mechanical है, logic एक line नहीं बदलेगा:

1. **Move:** `packages/{core,solver,validator,adapters,cli}/src` →
   `lib/{core,solver,validator,adapters,cli}/`;
   `apps/studio/src` → `src/`; `apps/studio/index.html` + `vite.config.ts`
   root पर। Test files साथ चलेंगे (core/solver/validator/adapters/cli के
   `.test.ts` lib के अंदर रहेंगे, build से exclude — आज भी ऐसा ही है)।
2. **Imports:** `@cse/*` के कुल **50 references, 14 files** में हैं (grep से
   गिना)। lib के अंदर relative imports (`../core/index.js` शैली), studio/tests
   में package-name subpath या Vite/vitest alias। यही सबसे बड़ा हाथ का काम है,
   और find-replace से होगा।
3. **package.json merge:** 7 files → 1। Root में exports/bin/files/
   sideEffects/dependencies:{} , react+vite+typescript+vitest
   devDependencies में। Workspaces field हटेगा।
4. **tsconfig:** 8 files → 2 (`tsconfig.json` studio/tests noEmit,
   `tsconfig.lib.json` lib → dist, declaration)। `paths` alias हटेंगे या
   सिर्फ़ dev के लिए रहेंगे।
5. **Build scripts:** root की लंबी `build:packages` chain हटेगी;
   `build:lib` = एक `tsc`, `build` = `vite build`।
6. **vercel.json:** output `apps/studio/dist` → `dist-studio`, build command
   simple। Deploy एक बार verify करना होगा।
7. **Docs:** architecture.md का monorepo section, README के commands/paths,
   BLUEPRINT की structure lines — sync करना होगा, वरना docs झूठ बोलेंगे।

**लागत का अंदाज़ा:** एक focused round का काम — moves + 50 import edits +
config merge + docs sync। कोई logic change नहीं, इसलिए verification साफ़ है:
**वही 118 tests pass, studio build pass, `npm pack --dry-run` में सिर्फ़
`dist/` दिखे, CLI `check` exit 0 दे।** चारों green = migration सही, एक भी
red = वहीं रुको। Risk सबसे ज़्यादा import paths और Vercel output में है,
दोनों ऊपर की checklist से पकड़े जाएँगे।

Publish round की अलग checklist (migration के साथ नहीं, बाद में): नाम तय +
npm availability, `private` हटाना, version `0.1.0` से शुरू, README में
install/usage, `publint` + types check, ESM-only का साफ़ बयान (CJS चाहिए
या नहीं — फैसला Founder का, UNKNOWN §5)।

---

**Checklist (Section 11):** [x] canonical object/conversion graph [x] solver bounds [x] performance measured [x] structure verdict Founder criterion पर

---

## 12. Contradictions log + UNKNOWN सूची (merged, QA-audited)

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

## 9. Saturation statement

- **जहाँ saturation आया:** इतिहास की तारीख़ें/व्यक्ति (Part 1 — तीन-चार sources के बाद वही दोहराव), theory effects की परिभाषाएँ (Pridmore classification के बाद), CSS Color 4/5 का draft दर्जा, WCAG/APCA की स्थिति, DTCG 2025.10 का रूप, OKLab matrices — इन पर नए sources नया तथ्य देना बंद कर चुके हैं। QA के 10 citation checks में भी यही दिखा: वही तथ्य हर जगह दोहराए गए, कोई नया विरोध नहीं आया।
- **जहाँ saturation नहीं आया:** (1) cusp की पूरी 360° table और non-monotonic क्षेत्र का पूरा scan — यह search से नहीं, अपने measurement से आएगा; (2) Helmholtz–Kohlrausch B:L और hue torsion की मापी मात्राएँ — primary data इस round में नहीं मिला; (3) Apple/Microsoft generation गणित और Tailwind/Ant/Polaris primary pages — खोले ही नहीं गए, saturation का सवाल ही नहीं; (4) recommended curve/threshold numbers का validation — heuristic प्रस्ताव हैं, user/property test के बिना पक्के नहीं होंगे; (5) APCA license का exact text और Figma OKLCH storage — एक-एक primary page खोलने से बंद होंगे।
- **कुल मिलाकर:** round अपने सवालों के जवाब के लिए saturated है — आगे की web research से नया तथ्य कम ही आएगा। बचे हुए सवाल research के नहीं हैं: **measurement के हैं** (scan, property run, visual test), **primary page खोलने के हैं** (Apple, Tailwind, APCA license, Figma), और **Founder फ़ैसलों के हैं** (नाम, CJS, anchors, 1,000-seed/PR)। अगला round research का नहीं, fix + verify का होना चाहिए।

---

---

## 13. Source सूची

हर part की पूरी source सूची (title, org/लेखक, साल, link, किस claim के लिए) नीचे है। Inline citations हर section में भी हैं।

### Part 1 sources

## 9. Source सूची — शीर्षक, org/लेखक, साल, link, किस claim के लिए

| # | शीर्षक / विवरण | Org / लेखक | साल | Link | किस claim के लिए |
|---|---|---|---|---|---|
| 1 | Colour wheel (Newton, Goethe, Chevreul) | Royal Society | 2021 | https://royalsociety.org/blog/2021/11/colour-wheel/ | Newton circle असमान हिस्से, Goethe 1809/1810, Chevreul simultaneous contrast |
| 2 | Young–Helmholtz theory | Wikipedia (secondary, तारीख़ों के लिए) | — | https://en.wikipedia.org/wiki/Young%E2%80%93Helmholtz_theory | Young 1802, Helmholtz 1850s, cone माप 1964, Maxwell 1857 |
| 3 | History of Colour Theory | LibreTexts / Coalinga College | — | https://human.libretexts.org/Courses/Coalinga_College/Color_Theory_and_Applications/01%3A_PART_1-_A_Brief_History_of_Color/1.02%3A_History_of_Colour_Theory | Maxwell RGB, Munsell 1905, Ostwald 1916/17 |
| 4 | The well-tempered color circle | PMC (peer-reviewed) | 2024 | https://pmc.ncbi.nlm.nih.gov/articles/PMC11342333/ | Ostwald 1917, Munsell eye-measure, Helmholtz chromaticity sketch |
| 5 | Colorimetry (RGB/XYZ, MacAdam, 1964 observer) | Gigahertz-Optik | — | https://www.gigahertz-optik.com/en-us/service-and-support/knowledge-base/basics-light-measurement/light-color/colorimetry/ | CIE 1931 primaries, 2°/10° observer, MacAdam 1942 |
| 6 | How Colour Is Measured | labcolor.net (secondary) | — | https://labcolor.net/how-colour-is-measured-from-the-eye-to-numerical-values/ | Wright/Guild, MacAdam ellipses आकार, Lab 1976 |
| 7 | CIE Fundamentals for Color Measurements | Ohno, NIST / IS&T NIP16 | 2000 | https://site-4eeda6fe6b24.proxynsfw.com/web-archive-org/web/20090515032644/http://www.physics.nist.gov/Divisions/Div844/facilities/photo/Publications/OhnoNIP16-2000.pdf | CIE 1960 deprecated, 1976 UCS, trichromacy/opponent इतिहास |
| 8 | CIE 1960 UCS Diagram | NIST Journal of Research | 1970 | https://nvlpubs.nist.gov/nistpubs/jres/74a/jresv74an1p23_a1b.pdf | CIE 1960 `(u,v)` formula और interim दर्जा |
| 9 | CIELAB Color Space | PrinterArchive (secondary) | — | https://printerarchive.net/guides/lab-color | Lab/Luv 1976, CMC 1984, CIE94, CIEDE2000 2001, formulas |
| 10 | Uniform Color Spaces | ResearchGate / Springer अध्याय | 2023 | https://www.researchgate.net/publication/370759494_Uniform_Color_Spaces | ΔE इतिहास, CMC/CIE94/CIEDE2000 क्रम |
| 11 | CIEDE2000 workshop slides | Melgosa / ICC color.org | 2013 | https://color.org/events/colorimetry/Melgosa_CIEDE2000_Workshop-July4.pdf | CIE Publ. 142-2001, पाँच corrections, reference conditions |
| 12 | HSV/HSL इतिहास | langsyn.org; chromonyms.com | — | https://langsyn.org/general-colour/ ; https://chromonyms.com/history.html | Smith/Joblove–Greenberg 1978, sRGB 1996→1999 |
| 13 | Selected facts history | semmix.pl | — | https://semmix.pl/color/models/emo11.htm | CIE 1913, ICC 1993, sRGB, CIEDE2000, OKLab साल |
| 14 | sRGB proposal | W3C | 1996 | http://www.w3.org/Graphics/Color/sRGB.html | sRGB proposal मूल |
| 15 | Comparing HSLuv to HSL | hsluv.org (Boronine project) | — | https://www.hsluv.org/comparison/ | HSLuv/HPLuv परिभाषा, chroma distortion |
| 16 | My Progress on HSLuv | Alexei Boronine | 2012 | https://www.boronine.com/2012/10/06/My-Progress-On-HUSL/ | HSLuv जन्म, HPLuv pastel |
| 17 | OKLab definition/methods | colortable.org (secondary, primary उद्धृत) | — | https://colortable.org/methods/oklab/ | OKLab fit CAM16/IPT, Ottosson primary पता, fit की सीमा |
| 18 | Oklab color space | Wikipedia (secondary) | — | https://en.wikipedia.org/wiki/Oklab_color_space | 2020-12-23 तारीख़, CSS Color 4 में 2021-12 से |
| 19 | HCT (hue chroma tone) | vocab.design (secondary) | — | https://vocab.design/hct | HCT = CAM16 hue/chroma + `L*` tone, tone 40/80 |
| 20 | Science of color design | Google Material | 2021 | https://m3.material.io/blog/science-of-color-design | Material HCT आधिकारिक विवरण |
| 21 | What the 500 in Blue-500 Means | hipuku.dev (secondary) | — | https://www.hipuku.dev/writing/what-the-500-in-blue-500-means | Carbon grade नियम, Radix 12 steps + APCA Lc, HCT 2021 |
| 22 | How do other color systems choose colors | colortokenskit.com (secondary) | — | https://colortokenskit.com/under-the-hood/other-color-systems/ | Material/Radix/Leonardo तुलना, tone-फ़र्क़ सीमा |
| 23 | CSS Color 4 | W3C | CR 2022 | https://www.w3.org/TR/css-color-4/ | OKLCH, display-p3, gamut mapping, JND 0.02, दर्जा |
| 24 | CSS Color 5 | W3C CSS WG | WD | https://drafts.csswg.org/css-color-5/ | color-mix, relative syntax, draft दर्जा |
| 25 | CSS Color HDR Module | W3C CSS WG | WD | https://drafts.csswg.org/css-color-hdr/ | rec2100-pq/hlg, HDR draft दर्जा |
| 26 | WCG/HDR Workshop Report | W3C | 2022 | https://www.w3.org/Graphics/Color/Workshop/report.html | Display P3 फैलाव, Rec.2020, CSS Color 4 CR जुलाई 2022 |
| 27 | Color on the Web and Broadcast | Chris Lilley, W3C | 2020 | https://svgees.us/DevCon2020/index.html | Rec.2020 primaries, BT.2100 PQ/HLG, P3 mastering |
| 28 | DTCG Resolver Module 2025.10 | Design Tokens Community Group | 2025 | https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/ | DTCG दर्जा, resolver, version टकराव |
| 29 | WCAG 2.2 | W3C | 2023 | https://www.w3.org/TR/WCAG22/ | Contrast gate, 1.4.1/1.4.3/1.4.11 |
| 30 | Ready to build on (DTCG/WCAG3 status) | socrea.com (secondary) | 2025 | https://socrea.com/issues/issue-002 | APCA WCAG3 से हटा 2023, algorithm तय नहीं |
| 31 | Tailwind v4 OKLCH | useuix.com (secondary) | 2025 | https://useuix.com/blog/tailwind-v4-oklch-palette | Tailwind v4 2025-01-22, palette OKLCH, कुछ steps sRGB से बाहर |
| 32 | OKLCH production support | useuix.com (secondary) | — | https://useuix.com/blog/oklch-browser-support | Browser versions, Baseline |
| 33 | All Effects of Psychophysical Variables (Pridmore) | PMC (peer-reviewed) | 2015 | https://pmc.ncbi.nlm.nih.gov/articles/PMC4393130/ | Bezold–Brücke, Abney, Helmholtz–Kohlrausch, Hunt, Stevens परिभाषाएँ |
| 34 | Color appearance model | Wikipedia (secondary) | — | https://en.wikipedia.org/wiki/Color_appearance_model | CIECAM02 Helmholtz–Kohlrausch model नहीं करता, Bartleson–Breneman |
| 35 | Chromatic adaptation basis/CAT16 | ultrablur.github.io (secondary, Li et al. उद्धृत) | — | https://ultrablur.github.io/en/cat/basis/ ; https://ultrablur.github.io/en/cat/cat16/ | von Kries formula, D formula, CAT02 negative, CAT16 2017 |
| 36 | Perception: metamerism/contrast/constancy | franklinite.org (secondary, CIE उद्धृत) | — | https://www.franklinite.org/color/perception | CIE metamerism परिभाषा, Chevreul उद्धरण, constancy आंशिक |
| 37 | Colour perception | Britannica | — | https://www.britannica.com/science/color/The-perception-of-colour | Constancy, metamerism, Bezold–Brücke, afterimage, opponent |
| 38 | Aesthetic response to color combinations | Schloss & Palmer, PMC (peer-reviewed) | 2011 | https://pmc.ncbi.nlm.nih.gov/articles/PMC3037488/ | Harmony/preference similarity से, complementary दावा नहीं टिकता |
| 39 | Increasing intensity increases perceived warmth | Hammond et al., Scientific Reports / PMC | 2024 | https://pmc.ncbi.nlm.nih.gov/articles/PMC11538445/ | Warm/cool ratings, intensity असर |
| 40 | Hue-heat thermal sensitivity | Scientific Reports | 2024 | https://www.nature.com/articles/s41598-024-71784-7 | Thermal comfort असर अस्थिर |
| 41 | Color appearance and basic color lexicons | Kay et al. (Berlin–Kay परंपरा) | 1999 | https://blutner.de/color/color.app.evol.pdf | Basic color terms क्रम, focal colors |
| 42 | Color dimensions definitions | darktable docs (CIE परिभाषाएँ) | — | https://docs.darktable.org/usermanual/5.6/en/special-topics/color-management/color-dimensions/ | Chroma/saturation/colorfulness, lightness/brightness/luminance |
| 43 | Color measures | semmix.pl | — | https://semmix.pl/color/models/emo171.htm | Absolute vs relative measures, chroma बनाम saturation उदाहरण |
| 44 | OKLCH explained / gamut slices | sikora.software (secondary) | — | https://sikora.software/blog/oklch-color-palettes | Cusp: yellow L≈0.91, blue L≈0.46 peak chroma |
| 45 | OKLCH converter reference | pixel360design.com (secondary) | — | https://pixel360design.com/oklch-color-converter/ | Yellow/blue/magenta OKLCH आँकड़े, C max ~0.32 |
| 46 | Irradiation / Helmholtz illusion | Gregory & Heard, QJEP (ResearchGate) | 1983 | https://www.researchgate.net/publication/16515516_Visual_Dissociations_of_Movement_Position_and_Stereo_Depth_Some_Phenomenal_Phenomena | Irradiation 1867, Weale उलट असर |
| 47 | Radix Colors | Radix / WorkOS | — | https://www.radix-ui.com/colors | 12 steps jobs |
| 48 | Atlassian color foundations | Atlassian | — | https://atlassian.design/foundations/color | Token grammar, meaning-first |
| 49 | Carbon color guidelines | IBM | — | https://www.carbondesignsystem.com/building-blocks/foundations/color/guidelines | Carbon themes/layering |
| 50 | Primer color usage | GitHub | — | https://primer.style/product/getting-started/foundations/color-usage/ | Primer tiers/themes |
| 51 | Fluent 2 color tokens | Microsoft | — | https://fluent2.microsoft.design/color-tokens | Fluent alias ढाँचा |
| 52 | Leonardo | Adobe (GitHub) | — | https://github.com/adobe/leonardo/blob/main/skills/leonardo-colors/SKILL.md | Contrast-ratio-first |
| 53 | Apple HIG colors सार | spookylab.ai (secondary) | — | https://docs.spookylab.ai/actions/hig-colors | Apple semantic dynamic colors — आंशिक UNKNOWN के साथ |
| 54 | Brightness/lightness/colorfulness in CIECAM02/CAM16 | Hellwig et al. | 2022 | https://github.com/ampas/aces-vwg-output-transforms/files/11161047/hellwig2022_PAP45.pdf | Appearance attributes परिभाषाएँ |
| 55 | Colour spaces review | Hastings & Rubin | 2012 | https://www.researchgate.net/publication/307690381_Colour_spaces_-_a_review_of_historic_and_modern_colour_models | Negative primaries, trichromacy इतिहास |

> नोट: जहाँ source secondary है, तालिका में लिखा है। Primary (W3C/CIE-परंपरा/peer-reviewed/official docs) को पहले रखा गया है; secondary सिर्फ़ वहाँ है जहाँ primary इस session में सीधा नहीं खुला या तारीख़-जाँच के लिए था।

### Part 2 sources

## 15. Source list (title, org, साल, link, किस claim के लिए)

| Title | Org / author | साल | Link | किस claim के लिए |
|---|---|---|---|---|
| CSS Color Module Level 4 | W3C | CR Draft 2026 | https://www.w3.org/TR/css-color-4/ | सारे CSS color functions, predefined spaces, gamut volume, interpolation, gamut mapping, named colors, powerless hue |
| CSS Color Module Level 5 | W3C | WD Oct 2026 | https://www.w3.org/TR/2026/WD-css-color-5-20261029/ | color-mix default oklab, interpolation spaces, relative color, light-dark, contrast-color, device-cmyk |
| CSS Color Module Level 5 (पुराना draft) | W3C | WD 2021 | https://www.w3.org/TR/2021/WD-css-color-5-20210722/ | पुराना color-mix default lch (contradiction) |
| A perceptual color space for image processing | Björn Ottosson | 2020, matrices updated 2021 | https://bottosson.github.io/posts/oklab/ | OKLab/OKLCH definition, D65, matrices, polar form |
| Oklab color space | Wikipedia | 2026 में पढ़ा | https://en.wikipedia.org/wiki/Oklab | OKLab CSS में आने का साल, CAM16/IPT fit (secondary) |
| HSL and HSV | Wikipedia | 2026 में पढ़ा | https://en.wikipedia.org/wiki/HSL_and_HSV | Smith 1978, Joblove & Greenberg 1978, XYZ 1931, Lab/Luv 1976 |
| Math — Human-friendly HSL | hsluv.org (Boronine) | साल UNKNOWN | https://www.hsluv.org/math/ | HSLuv/HPLuv definition, chroma bounds |
| The Science of Color & Design | Google Material | 2021 | https://m3.material.io/blog/science-of-color-design | HCT definition, tone = L*, HSL lightness की समस्या |
| material-color-utilities hct.ts | Google (GitHub mirror) | 2021 | https://chromium.googlesource.com/external/github.com/material-foundation/material-color-utilities/+/d28f86669c0bae54ebb54c710cc5caac85427979/typescript/hct/hct.ts | Tone difference 40/50 contrast guarantee, HCT ranges |
| CIECAM16 (colorimetry crate docs) | docs.rs | CIE 248:2022 का reference | https://docs.rs/colorimetry/0.0.6/x86_64-apple-darwin/colorimetry/cam/struct.CieCam16.html | CAM16 J/C/h ranges, viewing conditions |
| CIECAM02 Color Appearance | MetricGate | 2026 | https://metricgate.com/docs/ciecam02-color-appearance/ | CIECAM02 2002, correlates (secondary) |
| A viewing condition is an argument | colour-science-perception.com | 2026 में पढ़ा | https://www.colour-science-perception.com/essays/a-viewing-condition-is-an-argument/ | CIECAM02 negative tristimulus समस्या, CAM16 वजह (secondary) |
| Y′UV | Wikipedia | 2026 में पढ़ा | https://en.wikipedia.org/wiki/Y'UV | YIQ/YUV/YDbDr/YCbCr/YPbPr का फ़र्क़, BT.601 coefficients |
| YPbPr | Wikipedia | 2026 में पढ़ा | https://en.wikipedia.org/wiki/YPbPr | YPbPr analog, YCbCr digital, luma formulas |
| About color models | Figma Help | 2026 में पढ़ा | https://help.figma.com/hc/en-us/articles/360043042113-About-color-models | Figma Hex/RGB/HSL/HSB/CSS models, #RRGGBBAA |
| Manage color profiles in design files | Figma Help | 2026 में पढ़ा | https://help.figma.com/hc/en-us/articles/360039825114-Manage-color-profiles-in-design-files | Figma sRGB/P3 profile, Assign vs Convert |
| A world of color options in Adobe graphic design apps | Adobe Help | 2026 में पढ़ा | https://helpx.adobe.com/uk/creative-cloud/adobe-color-support.html | ANPA/DIC/Focoltone/HKS/Toyo/Trumatch counts, spot swatch, Pantone Connect |
| Digital Spot Color Systems | The Informed Illustrator | 2012 | https://www.theinformedillustrator.com/2012/09/process-versus-spot-color.html | Pantone 1963, Focoltone 1984, Trumatch 1990 (secondary, पुराना) |
| Colour systems | Rangefabriken | 2026 में पढ़ा | https://www.rangefabriken.se/en/colour-systems.html | NCS 1979, RAL Classic 1927, RAL Design 1993 Lab-based |
| Natural Color System | Wikipedia | 2026 में पढ़ा | https://en.wikipedia.org/wiki/Natural_Color_System | NCS notation, blackness/chromaticness/hue |
| What is the NCS Color System | WhtColor | 2026 | https://whtcolor.com/en/blog/what-is-ncs-color-system | NCS 1950/2050 atlas counts (secondary) |
| Color Systems Compared | Chroma Index | 2026 में पढ़ा | https://www.chromaindex.app/library/systems/color-systems-compared | Library counts में अंतर (contradiction) |
| Defining Color — Munsell | Pantone (PDF) | साल UNKNOWN | https://www.pantone.com/media/downloads/munsell/L10_315_Defining_Color_Munsell_en.pdf | Munsell HVC notation |
| ICC profile | Wikipedia | 2026 में पढ़ा | https://en.wikipedia.org/wiki/ICC_Profile | ICC 1993, PCS XYZ/Lab D50, v4.4 2022 |
| Perceptual quantizer | Wikipedia | 2026 में पढ़ा | https://en.wikipedia.org/wiki/Perceptual_quantizer | PQ ST 2084 2014, 0–10,000 cd/m², BT.2100 |
| HDR and SDR | Colourwise | 2026 में पढ़ा | https://colourwise.app/digital-colour/hdr-and-sdr | Diffuse white ~203 nits, PQ/HLG (secondary) |
| HDR Video Architecture | aicassindra.com | 2026 में पढ़ा | https://www.aicassindra.com/blogs/video/video_hdr.html | HLG BBC/NHK, ARIB STD-B67 (secondary) |
| Porter-Duff Compositing Operators | mediacoding.dev | 2026 में पढ़ा | https://mediacoding.dev/library/porter-duff-compositing-operators-explained | Porter-Duff 1984, premultiplied, source-over formula |
| Contrast-Color() Ships Everywhere | TalkingTech | 2026 | https://talkingtech.io/contrast-color-ships-everywhere-heres-where-it-quietly-fails/ | contrast-color Baseline Apr 2026, versions (secondary, MDN data आधारित) |
| CSS contrast-color() | Hongkiat | Dec 2026 | https://www.hongkiat.com/blog/css-contrast-color-text/ | contrast-color versions, black/white output (secondary) |
| contrast-color() Is Baseline | The DDS | 2026 | https://www.thedds.com.au/insights/contrast-color-baseline-design-tokens | Color 6 draft वाला दावा (contradiction) |
| CMYK vs RGB for Printing | MarkupTo | Dec 2026 | https://markupto.com/blog/cmyk-vs-rgb-for-print | device-cmyk कोई browser support नहीं (MDN आधारित) |
| device-cmyk() | MDN (mirror) | Apr 2026 update | https://mdn.hxlab.ir/en-US/docs/Web/CSS/Reference/Values/color_value/device-cmyk | device-cmyk syntax + no support |
| CSS oklch, color-mix, Relative Colors, light-dark | Tutorials Center | 2026 | https://tutorialscenter.com/css/modern-colors | Browser support साल: oklch/color-mix 2023, relative/light-dark 2024 (secondary) |
| Modern CSS Color Functions | Tidewave | 2026 | https://tidewave.net/blog/modern-css-color-functions-oklch-color-mix-and-relative-colors | वही support timeline (दूसरा source) |
| How do color-mix and relative colour syntax work | learn.sachinmaurya.com | 2026 में पढ़ा | https://learn.sachinmaurya.com/html-and-css/typography-colour-motion/color-mix-and-relative-colour | color-mix percentages/alpha नियम (secondary) |
| named-color data type | css.dev | Dec 2026 | https://css.dev/values/named-color | 148 named colors, 139 distinct, rebeccapurple |
| CSS Color Names | Web Designer Depot | 2026 में पढ़ा | https://webdesignerdepot.com/tools/css-color-names/ | 148 keywords, transparent/currentColor अलग हैं |
| Color Formats Cheatsheet | zipkit.dev | 2026 | https://zipkit.dev/cheatsheets/color-formats/ | color() predefined spaces list, Color 4 CR Draft Sep 2026 |
| What is a color space | glossary.cloud | 2026 | https://glossary.cloud/terms/color-space/ | Gamut volume, white points, OKLab hue linearity |
| Design Tokens Color Module 2025.10 | DTCG (W3C Community) | Oct 2025 | https://www.w3.org/community/reports/design-tokens/CG-FINAL-color-20251028/ | Structured color + hex fallback; Color 4 status वाला stale text |
| RGB working spaces compared | Auric Artisan | 2026 | https://auricartisan.com/library/learn/articles/2026-05-25-rgb-working-spaces-compared | Adobe RGB/Display P3/Rec2020/ProPhoto साल और primaries (secondary) |
| What Is ProPhoto RGB | Frame and Focal | 2026 में पढ़ा | https://frameandfocal.com/photography-glossary/what-is-prophoto-rgb | ProPhoto Kodak 1998, D50, gamma 1.8 (secondary) |
| Perceptual color models | Chromatone | 2026 में पढ़ा | https://chromatone.center/theory/color/models/perceptual/ | HWB Smith 1996 |
| Selected facts from history of color theory | semmix.pl | 2026 में पढ़ा | https://semmix.pl/color/models/emo11.htm | NTSC YIQ 1953, timeline (secondary) |
| WCAG 2.2 | W3C | 2023 Recommendation | https://www.w3.org/TR/WCAG22/ | Contrast ratio, एक byte से pass/fail |
| Figma color picker guide | Better Design | Nov 2026 | https://better-design.com/blog/figma-color-picker | Figma CSS model में oklch (secondary, contradiction 4) |

### Part 3 sources

## 20. Sources (primary पहले)

- CSS Color 4 (Candidate Recommendation): https://www.w3.org/TR/css-color-4/
- CSS Color 4 sample code: https://www.w3.org/TR/css-color-4/#color-conversion-code
- CSS Color 5 (Working Draft, color-mix): https://www.w3.org/TR/css-color-5/
- WCAG 2.2 (Recommendation): https://www.w3.org/TR/WCAG22/
- Ottosson, OKLab: https://bottosson.github.io/posts/oklab/
- Bradford matrices spec issue: https://github.com/w3c/csswg-drafts/issues/9607
- Sharma, Wu, Dalal 2005, CIEDE2000 implementation notes + test data:
  https://hajim.rochester.edu/ece/sites/gsharma/papers/CIEDE2000CRNAFeb05.pdf
- Machado, Oliveira, Fernandes 2009, IEEE TVCG 15(6), DOI 10.1109/TVCG.2009.113
- Brettel, Viénot, Mollon 1997, JOSA A 14(10), DOI 10.1364/JOSAA.14.002647;
  paper PDF: http://vision.psychol.cam.ac.uk/jdmollon/papers/Dichromatsimulation.pdf
- DaltonLens (MIT, CVD reference): https://github.com/DaltonLens/DaltonLens-Python
- APCA compliance/license: https://git.apcacontrast.com/documentation/minimum_compliance.html
- APCA license text: https://raw.githubusercontent.com/Myndex/SAPC-APCA/master/LICENSE.md
- APCA model walkthrough (W3C wiki):
  https://www.w3.org/WAI/GL/task-forces/silver/wiki/Visual_Contrast_of_Text_Subgroup/APCA_model
- Machado matrices transcription (secondary, Appendix A):
  https://rdrr.io/rforge/colorspace/src/R/cvd.R (colorspacious से adapted)
- Internal: `docs/color-science-spec.md`, `docs/research-notes.md`,
  `packages/core/src/{convert,gamut,metrics,cvd,categorical,types,index}.ts`,
  `packages/solver/src/index.ts` (cusp हिस्सा)

## Appendix A. Machado et al. 2009 — पूरे severity matrices (linear RGB)

Severity 0.0, 0.1, …, 1.0। बीच की severity के लिए पास के दो matrices के
बीच linear interpolate करो। Source (secondary transcription):
https://rdrr.io/rforge/colorspace/src/R/cvd.R — severity-1.0 rows engine
(`cvd.ts:40–56`) और research-notes §3.1 से exact match करती हैं; बाकी rows
paper table से एक-एक verify करना UNKNOWN §19.3 में दर्ज है।
Tritan rows approximate हैं (authors का tritanopia claim नहीं है)।

```text
protanomaly (severity → matrix rows):
0.0: [1,0,0] [0,1,0] [0,0,1]
0.1: [0.856167,0.182038,-0.038205] [0.029342,0.955115,0.015544] [-0.002880,-0.001563,1.004443]
0.2: [0.734766,0.334872,-0.069637] [0.051840,0.919198,0.028963] [-0.004928,-0.004209,1.009137]
0.3: [0.630323,0.465641,-0.095964] [0.069181,0.890046,0.040773] [-0.006308,-0.007724,1.014032]
0.4: [0.539009,0.579343,-0.118352] [0.082546,0.866121,0.051332] [-0.007136,-0.011959,1.019095]
0.5: [0.458064,0.679578,-0.137642] [0.092785,0.846313,0.060902] [-0.007494,-0.016807,1.024301]
0.6: [0.385450,0.769005,-0.154455] [0.100526,0.829802,0.069673] [-0.007442,-0.022190,1.029632]
0.7: [0.319627,0.849633,-0.169261] [0.106241,0.815969,0.077790] [-0.007025,-0.028051,1.035076]
0.8: [0.259411,0.923008,-0.182420] [0.110296,0.804340,0.085364] [-0.006276,-0.034346,1.040622]
0.9: [0.203876,0.990338,-0.194214] [0.112975,0.794542,0.092483] [-0.005222,-0.041043,1.046265]
1.0: [0.152286,1.052583,-0.204868] [0.114503,0.786281,0.099216] [-0.003882,-0.048116,1.051998]

deuteranomaly:
0.0: [1,0,0] [0,1,0] [0,0,1]
0.1: [0.866435,0.177704,-0.044139] [0.049567,0.939063,0.011370] [-0.003453,0.007233,0.996220]
0.2: [0.760729,0.319078,-0.079807] [0.090568,0.889315,0.020117] [-0.006027,0.013325,0.992702]
0.3: [0.675425,0.433850,-0.109275] [0.125303,0.847755,0.026942] [-0.007950,0.018572,0.989378]
0.4: [0.605511,0.528560,-0.134071] [0.155318,0.812366,0.032316] [-0.009376,0.023176,0.986200]
0.5: [0.547494,0.607765,-0.155259] [0.181692,0.781742,0.036566] [-0.010410,0.027275,0.983136]
0.6: [0.498864,0.674741,-0.173604] [0.205199,0.754872,0.039929] [-0.011131,0.030969,0.980162]
0.7: [0.457771,0.731899,-0.189670] [0.226409,0.731012,0.042579] [-0.011595,0.034333,0.977261]
0.8: [0.422823,0.781057,-0.203881] [0.245752,0.709602,0.044646] [-0.011843,0.037423,0.974421]
0.9: [0.392952,0.823610,-0.216562] [0.263559,0.690210,0.046232] [-0.011910,0.040281,0.971630]
1.0: [0.367322,0.860646,-0.227968] [0.280085,0.672501,0.047413] [-0.011820,0.042940,0.968881]

tritanomaly (approximate — tritanopia claim नहीं):
0.0: [1,0,0] [0,1,0] [0,0,1]
0.1: [0.926670,0.092514,-0.019184] [0.021191,0.964503,0.014306] [0.008437,0.054813,0.936750]
0.2: [0.895720,0.133330,-0.029050] [0.029997,0.945400,0.024603] [0.013027,0.104707,0.882266]
0.3: [0.905871,0.127791,-0.033662] [0.026856,0.941251,0.031893] [0.013410,0.148296,0.838294]
0.4: [0.948035,0.089490,-0.037526] [0.014364,0.946792,0.038844] [0.010853,0.193991,0.795156]
0.5: [1.017277,0.027029,-0.044306] [-0.006113,0.958479,0.047634] [0.006379,0.248708,0.744913]
0.6: [1.104996,-0.046633,-0.058363] [-0.032137,0.971635,0.060503] [0.001336,0.317922,0.680742]
0.7: [1.193214,-0.109812,-0.083402] [-0.058496,0.979410,0.079086] [-0.002346,0.403492,0.598854]
0.8: [1.257728,-0.139648,-0.118081] [-0.078003,0.975409,0.102594] [-0.003316,0.501214,0.502102]
0.9: [1.278864,-0.125333,-0.153531] [-0.084748,0.957674,0.127074] [-0.000989,0.601151,0.399838]
1.0: [1.255528,-0.076749,-0.178779] [-0.078411,0.930809,0.147602] [0.004733,0.691367,0.303900]
```

### Part 4 sources

## 12. Sources

**Standards / official guidance**
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- Understanding 1.4.3: https://w3c.github.io/wcag/understanding/contrast-minimum.html
- Understanding 1.4.11: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- CSS Color 4 (JND 0.02, OKLCH): https://www.w3.org/TR/css-color-4/
- APCA in a Nutshell: https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell.html
- APCA calculator/guidelines: https://apcacontrast.com/
- APCA compliance/license: https://git.apcacontrast.com/documentation/minimum_compliance.html
- MDN forced-colors: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors
- Chrome color guidance: https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/color

**Design systems (official)**
- Radix scale: https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale
- Radix aliasing: https://www.radix-ui.com/colors/docs/overview/aliasing
- Radix Colors (APCA targets): https://www.radix-ui.com/colors
- Material 3 system: https://m3.material.io/styles/color/system/how-the-system-works
- Material HCT science: https://m3.material.io/blog/science-of-color-design
- Leonardo: https://github.com/adobe/leonardo/blob/main/skills/leonardo-colors/SKILL.md
- Carbon color: https://www.carbondesignsystem.com/building-blocks/foundations/color/guidelines
- Atlassian color: https://atlassian.design/foundations/color
- Atlassian data-viz: https://atlassian.design/foundations/color/data-visualization-color
- Polaris v11 (archive): https://github.com/shopify/polaris-react-archive/blob/HEAD/polaris.shopify.com/content/previous-releases/version-11-color.mdx
- Fluent 2 color tokens: https://fluent2.microsoft.design/color-tokens
- Spectrum theme: https://opensource.adobe.com/spectrum-web-components/tools/theme
- Primer color considerations: https://primer.style/accessibility/design-guidance/color-considerations/
- Primer color usage: https://primer.style/product/getting-started/foundations/color-usage/
- Apple HIG dark mode: https://developer.apple.com/design/human-interface-guidelines/dark-mode

**Code truth (इस repo से)**
- `packages/solver/src/index.ts` — ladders, bells, anchors, repair, on-solid
- `packages/validator/src/index.ts` — contracts, thresholds, diagnostics
- `docs/color-science-spec.md`, `docs/research-premium.md` — पिछली research (ग़लतियाँ §8 में)
- Measure: built `dist` को node से read-only चलाकर, seeds blue/yellow/red/green/purple/gray, 2026-12-24

### Part 5 sources

## 10. Source list

- Machado, Oliveira & Fernandes 2009 (paper PDF): http://profs.ic.uff.br/~laffernandes/content/publications/journal/2009_tvcg_15(6)/machado_oliveira_fernandes-tvcg-15(6)-2009-corrected.pdf
- DaltonLens-Python (MIT, Brettel/Viénot/Machado reference): https://github.com/DaltonLens/DaltonLens-Python
- CVD prevalence table (Webvision/NCBI): https://www.ncbi.nlm.nih.gov/books/NBK11538/table/ch28kallcolor.T1/
- ColorBrewer scheme types: https://colorbrewer2.org/learnmore/schemes_full.html
- ColorBrewer colorblind-safe subset (SAS): https://blogs.sas.com/content/iml/2023/02/01/colorblind-safe-palettes-sas.html
- Atlassian data-viz color: https://atlassian.design/foundations/color/data-visualization-color
- Atlassian token examples: https://atlassian.design/components/tokens/examples
- DTCG Color module 2025.10: https://www.w3.org/community/reports/design-tokens/CG-FINAL-color-20251028/
- DTCG Format module 2025.10: https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/
- DTCG Resolver module 2025.10: https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/
- Terrazzo resolver guide: https://terrazzo.app/docs/guides/resolvers/
- MUI palette docs: https://mui.com/material-ui/customization/palette/
- MUI default theme viewer: https://mui.com/material-ui/customization/default-theme/?expand-path=$.palette.primary
- Tailwind v4 theme variables: https://tailwindcss.com/docs/theme
- Radix Colors: https://www.radix-ui.com/colors
- Radix aliasing guide: https://www.radix-ui.com/colors/docs/overview/aliasing
- Radix Themes color: https://www.radix-ui.com/themes/docs/theme/color
- Primer primitives color scales: https://github.com/primer/primitives/blob/HEAD/contributor-docs/design/color-scales.md
- Fluent 2 color tokens: https://fluent2.microsoft.design/color-tokens
- Style Dictionary tokens: https://styledictionary.com/info/tokens/
- Style Dictionary DTCG support: https://styledictionary.com/info/dtcg/
- WCAG responsibilities (1.4.1/1.4.11): https://www.w3.org/WAI/planning/arrm/visual-designer/
- CSS Color Adjustment (forced colors): https://drafts.csswg.org/css-color-adjust/#pages-supported-color-scheme
- Sequential colormap monotonicity: https://www.spatialworkflow.io/map-colour-explained/
- Viridis/cividis: https://scifigure.org/blog/scientific-color-palettes
- Apne docs/code: `docs/color-science-spec.md` §7–§8, `docs/research-notes.md` §3–§5,
  `packages/core/src/cvd.ts`, `packages/core/src/categorical.ts`,
  `packages/adapters/src/core-adapters.ts`, `packages/adapters/src/mapping-adapters.ts`,
  `packages/adapters/src/shared.ts`, `packages/adapters/src/diff.ts`,
  `packages/validator/src/index.ts`, `packages/solver/src/index.ts`

### Part 6 sources

## 5. Checklist + contradictions + UNKNOWN + sources

### 5.1 Checklist (इस part की)

- [x] CMYK naive vs ICC, rich black, TAC table, print adapter design
- [x] Display P3 strategy: sRGB-first, dual export, contrast नियम, target selection
- [x] HDR: draft status, dynamic-range-limit keyword बदलाव, SDR tokens का फैसला
- [x] CSS Color 5 हर feature: draft/support/adopt-wait-never + migration path
- [x] Canonical object, conversion graph, caching, determinism, lock/pin
- [x] Solver bounds जाँचे गए (gamut/maxChroma/cusp/repair/on-solid/fix-verify)
- [x] Diagnostics/fix design, self-test sweep, golden values, tolerances
- [x] Performance measured: build ~32 ms, build+validate 66–84 ms,
      adapters ~10 ms, tests 118/118 in 106 s, property 1,000 seeds 102 s
- [x] Monorepo: 4 options, बड़ी companies का evidence, exact folder tree,
      migration cost (50 imports / 14 files समेत)
- [ ] Restructure — **इस round में नहीं**, Founder/CEO के फैसले के बाद
- [ ] P3 cusp bug fix — code round में, §1.3
- [ ] README/spec stale numbers sync — docs round में, §1.3

### 5.2 Contradictions (खुले, छिपाए नहीं)

1. README "98 tests / 7 files / ~35 s" vs सच 118 / 8 / 106 s.
2. Spec "104 contracts / 12 adapters" vs सच 208 contracts (104×2 mode-groups)
   / 13 adapters; architecture.md इस मामले में सही है।
3. `gamut:'display-p3'` option vs cusp हमेशा sRGB — P3 mode आधा सच है।
4. Spec §9.3 "HDR UNKNOWN" vs CSS Color HDR Module WD का मौजूद होना —
   सही बयान "draft है, stable नहीं" है।
5. `dynamic-range-limit` keywords draft के अंदर बदले (`high/constrained-high`
   → `no-limit/constrained`) — HDR पर कोई भी आज का code कल टूट सकता है।
6. CSS Color 5 Working Draft है पर उसके features browsers में ship हैं —
   "draft = use मत करो" और "ship = standard है" दोनों ग़लत हैं; feature-wise
   फैसला ही सही है (§2.4)।
7. Blueprint "1,000 seeds/PR" vs measured 102 s — या sweep तेज़/parallel हो,
   या PR संख्या घटे; दोनों एक साथ सच नहीं रह सकते (§3.6)।
8. अलग packages का structure vs सबका एक ही version/एक साथ release —
   structure स्वतंत्रता का वादा करता है जो हम इस्तेमाल ही नहीं करते (§4.2a)।

### 5.3 UNKNOWN (जो सच में नहीं पता)

1. Library का final नाम और npm availability (`@cse` placeholder है) —
   नाम तय हुए बिना publish की कोई तारीख़ नहीं।
2. CSS Color 5 browser versions secondary source से हैं — MDN/caniuse से
   primary verify pending, खासकर `contrast-color()`।
3. ICC profiles bundle करने का license — print adapter बने तो profile
   user देगा या हम, ये कानूनी जाँच के बाद ही तय होगा।
4. CJS build चाहिए या ESM-only चलेगा — consumer की ज़रूरत पर निर्भर,
   Founder का फैसला।
5. `maxChromaCache` clear-all सच में thrash करता है या नहीं — profile
   किए बिना नहीं पता; optimization से पहले measure।
6. Repair-scan ही build time का सबसे बड़ा हिस्सा है — संभावना मज़बूत है,
   पर CPU profile नहीं लिया गया; दावा नहीं, अगला कदम है।
7. HDR module कब CR होगा और keywords फिर बदलेंगे या नहीं — किसी को नहीं पता।

### 5.4 Sources

Primary / official:
- CSS Color 5 (Working Draft): https://drafts.csswg.org/css-color-5/ ,
  https://www.w3.org/TR/2026/WD-css-color-5-20261203/
- CSS Color HDR Module (Working Draft): https://drafts.csswg.org/css-color-hdr/ ,
  https://www.w3.org/TR/2024/WD-css-color-hdr-1-20241217/
- ICC profile specification / rendering intents:
  http://www.color.org/specification/ICC1v43_2010-12.pdf ,
  https://www.color.org/iccmax/connection2/
- Radix Primitives repo (monorepo evidence): https://github.com/radix-ui/primitives
- Primer Primitives repo: https://github.com/primer/primitives

Secondary (ऊपर जहाँ use हुए, वहीं label किए गए):
- TAC limits: https://ctppress.com/blog/total-ink-coverage/ ,
  https://browserbasedtools.com/how-to/check-total-ink-coverage
- Naive CMYK vs ICC, dot gain, GCR: https://redbison.dev/blog/cmyk-vs-rgb-for-print
- Rich black / registration black: https://abljobs.com/knowledge/viscom/print-production-and-prepress/
- P3 progressive enhancement: https://www.dean.engineer/posts/designing-beyond-srgb/ ,
  https://svgees.us/Escape-sRGB/
- CSS Color 5 browser versions: https://auricartisan.com/css-color/
- package.json exports/sideEffects/tree-shaking:
  https://www.luis-ux.com/writing/package-json-is-a-product-surface ,
  https://teispace.com/resources/blog/writing-enterprise-grade-npm-packages ,
  https://www.package-publishing.com/tree-shaking-bundle-optimization/optimizing-bundle-size-for-frontend-libraries/

Internal (audit किए गए): `BLUEPRINT.md`, `docs/architecture.md`,
`docs/color-science-spec.md` (§9, §10, §11), `docs/packages.md`, root +
सारे package `package.json`, `packages/{core,solver,validator,adapters,cli}/src`,
`apps/studio/src`, `tests/property.test.ts`, `vitest.config.ts`,
`vercel.json`. Measured: `npm test` 118/118, 106.19 s; node timing §1.2
(Node v24.22.1, npm 10.9.4, dist build)।

---

## 14. Scratch से बनाना हो तो exact specification (बिना guess)

> Numbers दो तरह के हैं: **measured/spec** (पक्के) और **heuristic**
> (प्रस्ताव — 1,000-seed property run + visual test से validate करना
> होगा)। Heuristic को law मत समझो।

### 14.1 Structure (Founder criterion: normal frontend dev तुरंत समझे)

```
color-system-engine/
├── package.json        ← एक ही। exports=subpaths, bin=CLI,
│                          sideEffects:false, files:["dist"],
│                          dependencies:{} (zero!), React devDeps में
├── index.html          ← studio entry (normal Vite)
├── vite.config.ts      ← studio build → dist-studio/
├── tsconfig.json       ← studio + tests (noEmit)
├── tsconfig.lib.json   ← lib build → dist/ (tsc + declaration)
├── vitest.config.ts
├── vercel.json         ← build npm run build, output dist-studio
├── lib/                ← ★ publishable engine, zero dependency
│   ├── index.ts        ← main entry (solver + types)
│   ├── core/           ← color math, gamut, metrics, cvd, categorical
│   ├── solver/         ← system builder
│   ├── validator/      ← pair graph + diagnostics
│   ├── adapters/       ← 13 exporters
│   └── cli/            ← CLI main (bin यही)
├── src/                ← studio (React, normal frontend)
├── tests/              ← integration + premium + property
└── docs/
```

Scripts: `dev` (vite), `build` (studio), `build:lib` (tsc),
`test` (vitest), `cli` (node dist/cli/main.js)।
Exports: `"."`→dist/index.js, `"./core"`, `"./solver"`,
`"./validator"`, `"./adapters"`, `"./package.json"`।
Migration आज के 6-part monorepo से: mechanical — 50 `@cse/*` imports
14 files में, 7→1 package.json, 8→2 tsconfig; verify = वही 118 tests
+ studio build + `npm pack --dry-run` + CLI exit 0।

### 14.2 Canonical model

- Authoring: OKLCH seed। Storage/source-of-truth: OKLab float + alpha
  (या OKLCH + hue `null` जब C < ~0.02, powerless)।
- HEX सिर्फ़ derived export/fallback। CSS vars में hex fallback line
  पहले, OKLCH line बाद में।
- 8 families: primary, secondary, accent, neutral, success, warning,
  danger, info। Semantic anchors (OKLCH°): danger 27, warning 80,
  success 150, info 217; collision पर ±5° तक nudge allowed — दावा
  "never moved" मत लिखो, सीमा लिखो।
- Harmony offsets (secondary, accent): analogous (+32,−32),
  complementary (180,+32), split (150,210), triadic (120,240),
  tetradic (90,180), mono (0,0)। Harmony heuristic है, gate नहीं;
  default mono/analogous सुझाव।
- Neutral hues: cool 248°, warm 70°, brand = seed hue; neutral chroma
  base ~0.005–0.025 (measured range), shape
  `[0.5,0.6,0.8,0.9,1,1,1,1,1.25,1.25,0.9,0.7]`।
- Modes: light, dark, light-high-contrast, dark-high-contrast।
  Gamut target: srgb default, display-p3 enhancement; contrast हमेशा
  sRGB-rendered पर pass हो।

### 14.3 Ramp numbers (heuristic प्रस्ताव, Section 6 से)

12 steps, roles: 1 app bg, 2 subtle bg, 3 component bg, 4 hover,
5 active, 6 subtle border, 7 border, 8 strong border/focus, 9 solid,
10 solid hover, 11 low text, 12 high text।

L ladders (steps 1–8, 11 band से, 12):
- light: `[0.99,0.965,0.938,0.91,0.88,0.838,0.778,0.685,–,–,band,0.315]`
- light-HC: `[0.995,0.975,0.95,0.922,0.89,0.83,0.735,0.60,–,–,band,0.23]`
- dark: `[0.135,0.16,0.19,0.22,0.252,0.298,0.372,0.468,–,–,band,0.905]`
- dark-HC: `[0.09,0.115,0.15,0.182,0.215,0.272,0.365,0.50,–,–,band,0.955]`

Text target bands (on step 1; repair दोनों दिशाओं में):
- light: step11 5.0–6.5, step12 10.5–13
- dark: step11 6.0–8.5, step12 12–15
- light-HC: step11 7.5–9.5, step12 14–17
- dark-HC: step11 8.5–11, step12 15–18

Chroma bell (cusp chroma का fraction, हर step gamut cap ×0.98):
- BELL_LIGHT v2: `[0.04,0.06,0.10,0.14,0.18,0.25,0.37,0.55,0.97,0.94,0.42,0.30]`
- BELL_DARK v2: `[0.08,0.10,0.14,0.18,0.22,0.29,0.39,0.54,0.94,0.91,0.36,0.26]`
- Step 9 सबसे pure, step 10 उससे कम। Text chroma cap: light C≤0.09,
  dark C≤0.08 (heuristic)। Dark steps 1–3 absolute C cap 0.04।
- Adjacent steps ΔEOK ≥ ~0.02 (JND) रखो।
- Solid (9/10): cusp-seeking L (yellow हल्का, blue गहरा); bright hues
  (warning) को solid L ~0.72 तक छूट — Founder फ़ैसला pending
  (Section 12 contradiction)। Semantic solids में CVD lightness ladder
  ΔL 0.08–0.10 (Section 8) — solid bounds से टकराव QA ने Part 5 के
  पक्ष में सुलझाया।
- `maxChroma` binary search non-monotonic ray पर ग़लत है — पहले
  coarse scan से outermost in-gamut segment खोजो, फिर binary refine
  (Section 5)। Cusp gamut-aware हो (P3 mode में P3 cusp)।

### 14.4 Contrast contracts

- Gate: WCAG 2.2 ratio। Text 4.5 (HC 7.0), large/UI/focus 3.0
  (HC 4.5)। APCA advisory-only, gate कभी नहीं, "WCAG 3 compliant"
  कभी मत लिखो।
- Guarantee pairs: text11/12 on bg1/2/3 (+ own family step 3),
  label on solid9/10, focus border on bg1, placeholder।
  Advisory: component borders (स्थिति घोषित करो)। Warning-only:
  disabled (WCAG exempt), CVD confusion, meaning-zone collision।
- 208 contracts × mode-groups = 416 pair results; gates
  pass/warn/fail + severity counts, numeric health score नहीं।

### 14.5 CVD + data-viz

- Simulation: Machado severity 1.0 (anomalous के लिए severity <1
  matrices Appendix, Section 5); tritan warning-only सुझाव।
- Semantic separation floor ΔEOK 0.07 (heuristic, primary proof
  नहीं — UNKNOWN दर्ज); lightness ladder से separation, सिर्फ़ hue से
  नहीं; रंग कभी अकेला signal नहीं (icon/label साथ)।
- Categorical: default 7 series, max ईमानदारी से घोषित करो,
  `passes=false` छिपाओ मत, हर mark background पर ≥3:1 filter,
  light/dark hue identity एक रखो। Sequential: monotonic lightness;
  diverging: midpoint anchor; heatmap: separator + scale rules
  (Section 8 numbers)।

### 14.6 Tokens + exports

- Layers: primitive (family-step) → semantic (surface/text/border/
  action…) → component। Semantic canonical list एक, सब adapters उसी
  से; surface का मतलब हर जगह एक।
- DTCG 2025.10: color object `{colorSpace, components, alpha, hex}`,
  alias references, resolver `version:"2025.10"`, sets/modifiers/
  resolutionOrder (exact schema Section 9)। Status: Community Group
  Report, W3C Standard नहीं — लिखो।
- Adapters (13): css, tailwind, mui, dtcg, json, dataviz, material,
  fluent, primer, atlassian, apple, compose, figma। Mapping adapters
  पर honesty label। MUI: hex colors.json, main/light/dark/
  contrastText + official alpha action/text/divider values।
  Tailwind v4: `@theme` + `@custom-variant dark` ज़रूर।
  Forced-colors mapping CSS में system colors से।
- Versioning: token rename/value-shift = breaking, diff report ΔEOK
  सहित changelog में।

### 14.7 Engine + tests

- Canonical color: plain object `{l,c,h,alpha?}`, hue `null` जब
  powerless। Conversion graph hub = OKLab/XYZ; formulas Section 5
  copy-ready। Deterministic: mulberry32 seeded random + reproduce
  code; locks/pins invariance property test।
- Performance budget: buildSystem ~32 ms आज; studio slider के लिए
  debounce/lazy validate/Web Worker; property sweep 1,000 seeds
  ~102 s — PR में छोटा subset, nightly पूरा।
- Tests: golden vectors (spec examples), property 1,000 seeds
  (monotonic L, pair guarantees, gamut honesty, lock invariance,
  round-trip ΔE), gate-fail proof, export parse-valid, CLI exit
  0/1/2। आज: 118/118, 8 files।
- Print: naive CMYK claim कभी नहीं; ICC optional adapter, profile
  नाम सहित, TAC limits (300% FOGRA51/52, 320% GRACoL, 240/220
  newsprint)। HDR: draft है, tokens SDR, HDR claim कभी नहीं।
  CSS Color 5: color-mix adopt, relative/light-dark fallback सहित,
  contrast-color/@color-profile wait, device-cmyk never।

**Checklist (Section 14):** [x] exact tree [x] numbers heuristic label
सहित [x] contracts [x] test contract — कोई AI बिना guess बना सके,
सिवाय heuristic numbers के validation के, जो जानबूझकर खुला रखा है।
