# भाग 1 — इतिहास + सिद्धांत (History + Theory)

> **काम:** Altaf के Color System Engine के लिए पूरा research round, भाग 1।
> **भाषा:** आसान हिंदी (देवनागरी) + English technical terms। Formula और token नाम English/code में।
> **नियम:** हर factual claim के साथ source URL inline है। जहाँ primary source नहीं मिला, वहाँ `UNKNOWN` लिखा है — अंदाज़ा नहीं लगाया गया।
> **तारीख़-संदर्भ:** यह file 2026-12-24 के context में लिखी गई है; कुछ search results 2026 की बाद की draft तारीख़ें दिखाते हैं, उन्हें "draft listing" कहकर अलग रखा गया है, production सच नहीं माना गया।

---

## 0. मौजूदा research का audit — क्या सही, क्या ग़लत, क्या अधूरा

पढ़ी गई files: `docs/color-science-spec.md` (§1–2 मुख्य, बाक़ी संदर्भ), `docs/research-notes.md`, `BLUEPRINT.md`।

### 0.1 सही और दोबारा इस्तेमाल योग्य (verified, रखा गया)

- CSS Color 4 = Candidate Recommendation, Recommendation नहीं; CSS Color 5 = Working Draft — यह दर्जा सही है (https://www.w3.org/TR/css-color-4/ ; https://drafts.csswg.org/css-color-5/)।
- APCA core gate नहीं, WCAG 2.2 ही legal gate है; WCAG 3 का contrast algorithm तय नहीं — सही दिशा (https://www.w3.org/TR/WCAG22/)।
- DTCG 2025.10 = Final Community Group Report, W3C Standard नहीं — सही (https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/)।
- OKLab matrices, ΔEOK JND `0.02`, gamut mapping का clip-acceptance व्यवहार — spec से मेल खाता है (https://www.w3.org/TR/css-color-4/)।
- Harmony geometry को heuristic कहना — सही; नीचे §3.17 में peer-reviewed सबूत के साथ और मज़बूत किया गया है (https://pmc.ncbi.nlm.nih.gov/articles/PMC3037488/)।
- Declared pair graph, disabled = warning, numeric health score नहीं — ये design फ़ैसले हैं, इतिहास/सिद्धांत से टकराते नहीं।

### 0.2 ग़लत या भ्रामक (correct किया गया)

1. **"Young–Helmholtz 1801–1850s: तीन cone types (L/M/S)"** — cone का नाम L/M/S बाद की भाषा है; Young (1802) ने तीन receptor का अंदाज़ा लगाया, Helmholtz ने 1850 के आसपास उसे मात्रात्मक रूप दिया, cone absorption का सीधा माप 1964 में आया (https://en.wikipedia.org/wiki/Young%E2%80%93Helmholtz_theory)। "तीन cone मिल गए थे" कहना इतिहास को छोटा कर देता है।
2. **Newton का circle = hue angle का पूर्वज** — आधा सच। Newton का circle सात असमान हिस्सों में था, musical scale की नक़ल पर; बराबर hue angle वहाँ नहीं था (https://royalsociety.org/blog/2021/11/colour-wheel/)। आज का बराबर 0–360° hue बाद की engineering है।
3. **sRGB "1996 / IEC 61966-2-1:1999"** — spec में एक जगह "IEC 61966-2-1 1996" जैसा पढ़ा जा सकता है; सही क्रम: HP+Microsoft proposal 1996, IEC standard 1999 (https://semmix.pl/color/models/emo11.htm)।
4. **CIEDE2000 "2001 / Sharma 2005"** — formula CIE Publ. 142-2001 में आया, पर नाम का "2000" और बाद के standard रूप (CIE S 014-6/E:2013, ISO/CIE 11664-6) अलग-अलग साल हैं; एक ही साल लिखना भ्रामक है (https://color.org/events/colorimetry/Melgosa_CIEDE2000_Workshop-July4.pdf)।
5. **Helmholtz–Kohlrausch का source** — मौजूदा spec में secondary blog-type source है; नीचे peer-reviewed classification paper से बदला गया (https://pmc.ncbi.nlm.nih.gov/articles/PMC4393130/)।
6. **"ΔEOK ≥ 0.02 = step दिखेगा"** — JND gamut-mapping acceptance के लिए है; "दिखना" और "turant पहचानना" अलग हैं, यह spec ख़ुद §4.4 में कहता है पर §2.4 में ढीला पड़ जाता है। नीचे दोनों अलग रखे गए हैं।

### 0.3 अधूरा (यह भाग भरता है)

- Goethe, Ostwald, Maxwell, CIE 1960 UCS, CIE 1964 observer, CMC, CIE94, ICC, HSLuv/HPLuv, CIECAM02, CAM16, Display P3, Rec.2020, HDR, HCT — timeline में नहीं थे या एक line में थे।
- Theory में: Bezold–Brücke, Abney, Hunt, Stevens, chromatic adaptation (von Kries/CAT02/CAT16), hue torsion, cusp/gamut shape, chroma vs saturation vs colorfulness, lightness vs brightness vs luminance, warm/cool, color constancy, metamerism, afterimage, irradiation, semantic meaning, color naming — ज़्यादातर ग़ायब थे।
- Adopted vs rejected (Apple/Microsoft/Google/GitHub/Atlassian/Adobe) का सबूत-आधारित हिस्सा नहीं था।
- Ottosson primary URL "UNKNOWN" था — अब primary पता दर्ज है: `https://bottosson.github.io/posts/oklab/` (यह पता secondary sources में उद्धृत है: https://colortable.org/methods/oklab/ ; सीधा fetch इस session में नहीं हुआ, इसलिए "पता verified, page-शब्द UNKNOWN" लिखा गया है)।

---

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

## 4. मौजूदा system पर फ़ैसला — correct / partially / wrong

System संदर्भ: OKLCH seed, 8 families × 12 role steps, hue-aware cusp ramp + hue torsion + per-hue dark remap, semantic anchors success 150 / warning 80 / danger 27 / info 217, harmony modes analogous/complementary/split/triadic/tetradic/mono।

| फ़ैसला | Verdict | सबूत | बेहतर विकल्प | Migration cost |
|---|---|---|---|---|
| OKLCH canonical model, hex सिर्फ़ encoding | **Correct** | OKLab CAM16/IPT fit, blue hue-shift घटा (https://colortable.org/methods/oklab/); CSS Color 4 में शामिल, browser Baseline (https://useuix.com/blog/oklch-browser-support); Tailwind v4 ने default बनाया (https://useuix.com/blog/tailwind-v4-oklch-palette) | HCT तब, जब Material-native generation चाहिए — पर वह CSS-native नहीं (https://vocab.design/hct)। Core OKLCH ही रहे | कोई नहीं |
| 12 role steps (1–2 bg, 3–5 component, 6–8 border, 9–10 solid, 11–12 text) | **Correct (convention के रूप में)** | Radix का documented job-विभाजन (https://www.radix-ui.com/colors); Material/Primer भी role-pair सोच रखते हैं (§2.4) | Alpha variant हर step का जोड़ना (Radix देता है, हम नहीं — मौजूदा spec §11.2) | Medium: alpha token + composite contrast contracts |
| 8 families (3 brand + neutral + 4 semantic) | **Partially** | Semantic चार (success/warning/danger/info) industry convention है (§2.4); पर family गिनती का कोई वैज्ञानिक optimum नहीं — यह product फ़ैसला है, science नहीं | Chart/categorical pack अलग रखना (Atlassian 5–6 की सीमा, मौजूदा spec §7.4) — core में मत घुसाओ | छोटा: दस्तावेज़ में "product फ़ैसला" label |
| Hue-aware cusp ramp (bell cusp से normalized) | **Correct** | Cusp lightness hue के साथ बहुत बदलती है — yellow `L≈0.97`, blue `L≈0.45` (§3.9); एक curve सब पर copy करना ग़लत साबित होता है | Cusp के साथ-साथ adjacent step ΔEOK ≥ JND की जाँच जोड़ो (मौजूदा spec §11.2 में कमी दर्ज है) | Medium: property test + ladder tuning |
| Hue torsion (ramp में हल्का hue घुमाव) | **Partially** | दिशा सही है — Abney/Bezold–Brücke और constant-hue lines का मुड़ना असली है (§3.2, §3.3, §3.8); पर torsion की मात्रा किसी मापे गए data से नहीं आई — heuristic है | मात्रा को heuristic label दो; हो सके तो constant-hue data (IPT परंपरा) से तुलना करके मात्रा तय करो, अंदाज़े से नहीं | छोटा: label + doc; Medium अगर data-fit करना हो |
| Per-hue dark remap (invert नहीं) | **Correct** | Bezold–Brücke + Hunt + irradiation तीनों कहते हैं dark में वही number वही अनुभव नहीं (§3.2, §3.5, §3.16); सब बड़े systems dark दोबारा author करते हैं (§2.4) | Dark में font weight/tracking समायोजन studio UI में भी (irradiation) — engine token से बाहर का काम है, पर note रखो | कोई नहीं (engine); छोटा (studio) |
| Semantic anchors: success 150, warning 80, danger 27, info 217 (OKLCH hue) | **Partially** | दिशा convention से मेल खाती है: green ~142–150, yellow/amber ~80–110, red ~27–29, blue ~217–264 के आसपास के संदर्भ आँकड़े मिलते हैं (https://pixel360design.com/oklch-color-converter/); पर सटीक number (150 ही क्यों, 145 क्यों नहीं) का कोई primary सबूत नहीं — naming boundaries भाषा से हिलती हैं (§3.19), unique hues व्यक्ति से (§3.20) | Anchor को "convention + CVD जाँच से चुना" कहो, "science से तय" नहीं; warning 80 पर ख़ास ध्यान — yellow cusp हल्का है (§3.9), warning solid पर text contrast सबसे कठिन होगा, on-solid रंग (dark text) पहले से तय रखो | छोटा: label + warning on-solid नियम स्पष्ट करना |
| "Semantic anchors never moved" दावा बनाम code का ±5° nudge | **Wrong (दावा)** | मौजूदा spec §11.2/§11.3 में दर्ज टकराव — दावा और code दोनों सच नहीं हो सकते | या nudge हटाओ, या दावा बदलकर "±5° तक, collision से बचने के लिए" लिखो। मेरी राय: दावा बदलो, nudge रखो — collision असली समस्या है, पर सीमा और वजह लिखी हो | छोटा: एक फ़ैसला + doc sync |
| Harmony modes: analogous/complementary/split/triadic/tetradic/mono | **Partially — heuristic के रूप में correct, law के रूप में wrong** | Schloss & Palmer 2011: harmony/preference hue similarity से बढ़ते हैं, complementary दावा नहीं टिकता (§3.17) | Modes को "starting point" label हर surface पर; असली गुणवत्ता gates (contrast/gamut/CVD) और component preference से आएगी। Mono/analogous को default सुझाव रखना सबूत के ज़्यादा पास है, triadic/tetradic को "bold/experimental" कहना ईमानदार होगा | छोटा: label + default क्रम |
| Warm/cool neutral tint (अगर mood preset में है) | **Partially** | Rating में संबंध मज़बूत, असली comfort में कमज़ोर (§3.12) | Mood heuristic label; gate कभी नहीं | छोटा: label |
| APCA gate नहीं, WCAG 2.2 gate | **Correct** | WCAG 3 algorithm तय नहीं, APCA license सीमित (§2.3) | APCA advisory package अलग, license note के साथ | कोई नहीं |
| DTCG 2025.10 export + flat files | **Correct** | Final CG Report, पर tool support असमान, resolver `version` टकराव (§1, §2.1) | Schema से `version` re-verify करके pin करो | छोटा |
| CSS Color 5 features core में नहीं | **Correct** | Working Draft (§2.3) | Progressive enhancement + fallback | कोई नहीं |

**बिना सबूत की तारीफ़ नहीं:** ऊपर "Correct" वहाँ लिखा है जहाँ या तो standard है, या मापा गया असर है, या कई बड़े systems का साझा व्यवहार है। जहाँ सिर्फ़ हमारी पसंद है (8 families, anchor के सटीक number, torsion की मात्रा), वहाँ "Partially" लिखा है — पसंद ग़लत नहीं है, पर उसे science कहना ग़लत होगा।

---

## 5. Saturation note — नए sources कहाँ से नया तथ्य देना बंद कर गए

- इतिहास के साल/व्यक्ति: तीन-चार sources के बाद वही तारीख़ें दोहराने लगीं (Newton 1704, Chevreul 1839, Munsell 1905, CIE 1931/1976, sRGB 1996→1999, OKLab 2020-12-23)। वहाँ saturation आया।
- Theory effects के नाम/परिभाषाएँ: Pridmore classification paper (https://pmc.ncbi.nlm.nih.gov/articles/PMC4393130/) के बाद बाक़ी sources वही परिभाषाएँ दोहरा रहे थे।
- जहाँ saturation **नहीं** आया: (1) cusp की पूरी 360° table, (2) Helmholtz–Kohlrausch के सटीक B:L numbers, (3) hue torsion की मापी मात्रा, (4) Apple/Microsoft के generation गणित के primary विवरण। ये UNKNOWN में दर्ज हैं — और search से blog-copy ही मिल रहा था, primary नहीं, इसलिए रोका गया।

---

## 6. Checklist

- [x] Newton prism/wheel, Goethe, Young–Helmholtz, Chevreul 1839, Maxwell, Helmholtz — timeline में, सबूत के साथ
- [x] Munsell 1905, Ostwald, CIE 1931 XYZ/observer, MacAdam ellipses, CIE 1960 UCS, CIE 1964 observer
- [x] Lab/Luv 1976, HSV/HSL 1978, CMC 1984, CIE94, sRGB IEC 61966-2-1 (1996 proposal → 1999 standard), ICC 1993, CIEDE2000
- [x] HSLuv/HPLuv, CIECAM02, CAM16/CAT16, Material color/HCT 2021, IBM Carbon, Atlassian tokens, Radix Colors, Adobe Leonardo
- [x] OKLab Ottosson 2020, OKLCH, CSS Color 4/5 दर्जा, Display P3, Rec.2020, HDR (BT.2100 + CSS HDR draft), APCA/WCAG3 draft, DTCG 2025.10 + Resolver
- [x] हर row: साल, व्यक्ति/company, क्या बदला, समस्या हल, क्या तोड़ा, किसने बदला
- [x] सबसे नया 2025–2026, deprecated सूची, draft-not-production-safe सूची
- [x] Adopted vs rejected: Apple/Microsoft/Google/GitHub/Atlassian/Adobe (+ IBM/Tailwind), सबूत के साथ, UNKNOWN जहाँ primary नहीं मिला
- [x] Theory: simultaneous contrast, Bezold–Brücke, Abney, Helmholtz–Kohlrausch, Hunt, Stevens
- [x] Chromatic adaptation von Kries/CAT02/CAT16 formula के साथ
- [x] Hue torsion/constancy lines, cusp/gamut shape per hue numbers के साथ
- [x] Chroma vs saturation vs colorfulness; lightness vs brightness vs luminance
- [x] Warm/cool, color constancy, metamerism, afterimage, irradiation
- [x] Harmony evidence (science या culture), semantic meaning संस्कृति के हिसाब से, color naming boundaries
- [x] मौजूदा system के हर संबंधित फ़ैसले पर verdict + सबूत + विकल्प + migration cost
- [x] मौजूदा research का audit: सही / ग़लत / अधूरा अलग-अलग
- [x] Saturation note

## 7. Contradictions — जहाँ sources आपस में टकराते हैं

| # | टकराव | स्थिति |
|---|---|---|
| C1 | DTCG Resolver `version`: table में `2025-10-01`, prose में `2025-11-01`, tools `2025.10` लेते हैं (https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/) | UNKNOWN — schema से re-verify ज़रूरी |
| C2 | Harmony: Schloss & Palmer 2011 (similarity पसंद) बनाम नए contrast-preference दावे | Peer-reviewed पक्ष मज़बूत; दूसरा पक्ष preprint, इस session में verify नहीं — heuristic label ही सुरक्षित |
| C3 | "Semantic anchors never moved" (doc) बनाम ±5° nudge (code) | एक ग़लत है; §4 में फ़ैसला सुझाया है |
| C4 | Radix text guarantee APCA Lc में बनाम legal WCAG ratio | दोनों अपने स्थान पर; हमारा gate WCAG |
| C5 | CIEDE2000 का साल: नाम में 2000, CIE Publ. 142-2001, standard रूप 2013/ISO | तीनों अलग घटनाएँ हैं, एक साल लिखना भ्रामक |
| C6 | CSS Color 4 CR है पर browsers ship कर चुके; Color 5 WD है पर `color-mix()` ship है | Ship होना standard होना नहीं; दर्जा ईमानदारी से लिखो |
| C7 | Material tone-फ़र्क़ नियम ("50 = 4.5:1") बनाम exact ratio (कभी 4.48:1) | अंदाज़ा है, guarantee नहीं; validator exact मापेगा |
| C8 | Warm/cool rating मज़बूत बनाम thermal comfort असर कमज़ोर/अस्थिर | दोनों सच हैं, अलग सवालों के जवाब हैं |

## 8. UNKNOWN सूची — कारण के साथ

1. **Ottosson primary page के शब्द** — पता `https://bottosson.github.io/posts/oklab/` secondary sources में उद्धृत है (https://colortable.org/methods/oklab/), पर page इस session में सीधा fetch नहीं हुआ। तारीख़ 2020-12-23 दो sources से मेल खाती है।
2. **Cusp की पूरी 360° table (sRGB/P3)** — तीन hue के आँकड़े दो sources से मिले; पूरी table primary से verify नहीं। Engine को यह table अपने numeric खोज से बनानी चाहिए, copy नहीं करनी चाहिए।
3. **Helmholtz–Kohlrausch सटीक B:L numbers** — दिशा और क्रम (yellow सबसे कम, blue/red सबसे ज़्यादा) peer-reviewed source से पक्का; table नहीं मिली।
4. **Hue torsion की मापी मात्रा per hue** — असर असली है, मात्रा का data इस session में नहीं मिला; heuristic label रहेगा।
5. **Bezold–Brücke invariant hues की सटीक wavelength** — primary verify नहीं हुआ।
6. **Apple HIG / Microsoft Fluent generation गणित primary विवरण** — secondary सार मिला, primary page सीधा verify नहीं; adoption तालिका में आंशिक UNKNOWN दर्ज है।
7. **China stock-market red/green परंपरा** — आम जानकारी है, primary source इस session में नहीं; hardcode मत करो।
8. **World Color Survey के सटीक आँकड़े** — secondary source से आए; दिशा पक्की, आँकड़े आंशिक UNKNOWN।
9. **2025–2026 में कोई नया perceptual standard** — सबूत नहीं मिला; draft listings ही आए। "नहीं है" का दावा भी नहीं किया गया — UNKNOWN है।
10. **Unique hues के universal angle** — व्यक्ति-दर-व्यक्ति हिलते हैं; एक number का दावा ग़लत होगा।
11. **Harmony का universal measured threshold** — मौजूद नहीं; angle gate कभी नहीं बनेगा।
12. **Semantic anchor numbers (150/80/27/217) का primary सबूत** — convention से मेल है, मापा गया optimum नहीं।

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
