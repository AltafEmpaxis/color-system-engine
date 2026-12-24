# Part 4 — Ramp Science + Contrast Contracts (Phase 5 + Phase 6)

> **काम:** सिर्फ़ research। कोई code change, deploy या push नहीं हुआ।
> **भाषा:** आसान हिंदी (देवनागरी) + English technical terms।
> **तारीख़:** 2026-12-24 को code पढ़ा गया और engine को read-only (node, built `dist`) चलाकर measure किया गया।
> **सच का नियम:** brief या पुरानी doc और code में फ़र्क़ हो तो **code ही सच है**। हर फ़र्क़ नीचे log किया गया है।
> **दावा-नियम:** हर बड़े दावे के साथ official source का URL है; महत्वपूर्ण दावों पर 2 sources हैं। जहाँ पक्का सबूत नहीं मिला, वहाँ `UNKNOWN` लिखा है — number invent नहीं किया गया।

---

## 0. एक पंक्ति में verdict

1. **12-step role scale रखो, मत बदलो।** Step count सही है; ग़लती count में नहीं, curve के आकार और text-solving के target में है।
2. **सबसे बड़ी ramp ग़लती:** dark mode में text step 11 असल में "low-contrast text" है ही नहीं — measure किया गया ratio **~10.3–11.0:1** है (target 4.5), और step 12 **~15–16:1** है। यानी dark में दोनों text steps लगभग एक जैसे तेज़ हैं, hierarchy मर जाती है, और आँख पर halation (चमक फैलना) का ख़तरा बढ़ता है।
3. **दूसरी बड़ी ग़लती:** lightness ladder बराबर नहीं है — step 7→8 और 10→11 पर ΔEOK का jump **0.13–0.28** (बहुत बड़ा) है, जबकि step 1→2 पर सिर्फ़ **0.013–0.020** (एक JND 0.02 से भी कम, यानी दो steps दिखने में लगभग एक)। Ramp "सीढ़ी" नहीं, "दो चट्टानें और बीच में मैदान" है।
4. **Contrast contract का ढाँचा सही है** (declared pair graph, cross-product नहीं), पर तीन छेद हैं: **focus ring का कोई contract नहीं**, **placeholder का कोई contract नहीं**, और **अपनी ही family के step 3 पर step 11 text का contract नहीं** (हालाँकि आज के numbers में वो पास हो जाता है — guarantee नहीं, संयोग है)।
5. **HC (high-contrast) mode अब सच में gate होता है** — पुरानी spec doc का "HC gate नहीं होता" वाला दावा आज के code पर ग़लत है (देखो §1.3)। लेकिन on-solid label HC में भी 4.5:1 पर ही रुकता है; उसे "AAA" कहना ग़लत होगा, code खुद उसे `large-text` kind कहता है — ये ईमानदारी सही है, नाम साफ़ रखना होगा।

---

## 1. Code truth — आज engine असल में क्या करता है

Source: `packages/solver/src/index.ts` और `packages/validator/src/index.ts` पूरे पढ़े गए।

### 1.1 Solver के असली numbers

| चीज़ | Code का सच |
|---|---|
| Families | 8 — primary, secondary, accent, neutral, success, warning, danger, info |
| Steps | 12 प्रति family; roles: 1 app-bg, 2 subtle-bg, 3 component-bg, 4 component-hover, 5 component-active, 6 subtle-border, 7 border, 8 strong-border, 9 solid, 10 solid-hover, 11 low-contrast-text, 12 high-contrast-text |
| Modes | 4 — light, dark, light-high-contrast, dark-high-contrast |
| Light ladder (L, steps 1–8, 11, 12) | `[0.99, 0.972, 0.948, 0.922, 0.895, 0.858, 0.805, 0.72, –, –, 0.50, 0.33]` |
| Light-HC ladder | `[0.995, 0.982, 0.962, 0.94, 0.915, 0.85, 0.74, 0.60, –, –, 0.42, 0.24]` |
| Dark ladder | `[0.128, 0.148, 0.178, 0.205, 0.232, 0.275, 0.35, 0.46, –, –, 0.805, 0.925]` |
| Dark-HC ladder | `[0.085, 0.105, 0.14, 0.17, 0.20, 0.26, 0.36, 0.50, –, –, 0.87, 0.965]` |
| BELL_LIGHT (cusp chroma का fraction) | `[0.05, 0.07, 0.11, 0.15, 0.19, 0.26, 0.34, 0.48, 0.95, 1.0, 0.50, 0.36]` |
| BELL_DARK | `[0.10, 0.12, 0.16, 0.20, 0.24, 0.30, 0.38, 0.50, 0.92, 0.98, 0.42, 0.30]` |
| Neutral shape (absolute chroma = base × shape) | `[0.5, 0.6, 0.8, 0.9, 1, 1, 1, 1, 1.25, 1.25, 0.9, 0.7]`; base chroma cool/warm = 0.014, brand = 0.02, energy से `min(energy,1.2)` तक बढ़ता है |
| Semantic anchors (OKLCH hue°) | danger 27, warning 80, success 150, info 217 — **लेकिन** पास के chromatic seed की तरफ़ अधिकतम **±5° nudge** होता है (proximity-weighted) |
| Harmony offsets (secondary, accent) | analogous [+32, −32], complementary [180, +32], split [150, 210], triadic [120, 240], tetradic [90, 180], mono [0, 0] |
| Neutral hues | cool 248°, warm 70°, brand = seed hue |
| textTarget / borderTarget | normal modes 4.5 / 3.0; HC modes 7.0 / 4.5 |
| Repair | step 8, 11, 12 और on-solid सिर्फ़ L बदलकर (hue स्थिर) target + 0.04 margin तक repair होते हैं; measure rendered hex पर होता है |
| Solid L | hue के gamut cusp की तरफ़, bounds में बँधा: light `clamp(cuspL, 0.52, 0.62)` (HC: 0.46–0.50), dark `clamp(cuspL, 0.55, 0.72)` (HC: 0.62–0.72); seed lightness 45% खींचती है |
| Solid hover (step 10) | light में solid L − 0.032, dark में + 0.032 |
| On-solid | tinted near-white (L 0.99) या near-black (L 0.14), जो बेहतर measure करे; 4.54 तक extreme की तरफ़ धकेला जाता है — **mode-aware नहीं है, HC में भी यही 4.54** |
| Energy | 0.4–1.5 clamp; chroma budget का multiplier; gamut cap (`maxChroma × 0.98`) हमेशा ऊपर से काटता है |
| Budget | primary = seed chroma / cusp chroma (0.18–1 clamp); secondary ×0.85 (mono ×0.55); accent ×1.0 (mono ×1.1); semantic fixed 0.92 |
| Dark surface tint cap | dark steps 1–3 पर absolute chroma ≤ 0.04 |
| Pins | exact, कभी नहीं हिलते; pin contract तोड़े तो validator fail बोलता है |

### 1.2 Validator के असली contracts (gin kar)

`defaultContracts()` दो groups बनाता है — normal (light+dark) और HC (light-HC+dark-HC)। प्रति group:

| Contract | गिनती प्रति group | Threshold normal | Threshold HC | Kind |
|---|---|---|---|---|
| family.11 on family.1, family.2 | 8 × 2 = 16 | 4.5 | 7.0 | text |
| family.12 on family.1–5 | 8 × 5 = 40 | 4.5 | 7.0 | text |
| family.8 on family.1, family.2 | 8 × 2 = 16 | 3.0 | 4.5 | non-text |
| on.family.9, on.family.10 | 8 × 2 = 16 | 4.5 | 4.5 | text / HC में large-text |
| neutral.11/12 on हर family.3 | 8 × 2 = 16 | 4.5 | 7.0 | text |
| neutral.8 on neutral.3 (disabled) | 1 | 3.0 | 4.5 | legibility (warn-only) |
| **कुल प्रति group** | **105** | | | |

- कुल contracts = 105 × 2 groups = **210? नहीं — measure में 208 आए**, क्योंकि dedup (`seen` set) neutral.11-on-neutral.3 और neutral.12-on-neutral.3 को दोबारा नहीं गिनता (वे family वाले loop में पहले से हैं): प्रति group 105 − 2 = **103**, कुल **206**… लेकिन measure में `defaultContracts().length = 208` आया। हिसाब फिर से: family loop प्रति family 2+5+2+2 = 11, × 8 = 88; neutral-cross 16; disabled 1; कुल 105। Dedup सिर्फ़ neutral.11-on-neutral.3 (पहले से `neutral.11-on-neutral.2`? नहीं, bg अलग है — 3 बनाम 2, तो dedup नहीं)… असल में neutral-cross में `neutral.12-on-neutral.3` family loop के `neutral.12-on-neutral.3` (bg 1–5 में 3 शामिल) से duplicate है, और `neutral.11-on-neutral.3` नया है। तो प्रति group 105 − 1 = **104**, कुल **208 contracts**, हर contract 2 modes में चलता है = **416 pair results**। Measure ने ठीक यही दिया: contracts 208, pairs 416। ✓
- इसके अलावा non-pair diagnostics: CVD confusion (semantic solids, ΔEOK < 0.07 warning), gamut badge सचाई, pin exactness, locked hue, collision (ΔH ≤ 15° और ΔEOK ≤ 0.14 warning)।

### 1.3 Brief / पुरानी doc बनाम code — फ़र्क़ log (code = सच)

| # | Brief/doc का दावा | Code का सच | असर |
|---|---|---|---|
| D1 | "104 contracts × 4 modes = 416" (color-science-spec §6.2, §11) | **208 contracts, हर एक 2 modes में = 416 pairs**। Pair गिनती वही, contract गिनती दोगुनी | Doc का number ग़लत; marketing में "104 contracts" मत बोलो |
| D2 | "HC validator में gate नहीं होता, सब modes में 4.5/3.0" (spec §11.2, fix #1) | **Fix हो चुका है**: HC contracts text 7.0, non-text 4.5 हैं; solver targets भी 7.0/4.5 | Spec का top fix #1 अब done है; doc update चाहिए |
| D3 | "on-solid fixed ~4.54, HC में 7 नहीं खोजता" (spec §11.2) | अब भी सच — लेकिन validator HC on-solid को जान-बूझकर `large-text` 4.5 रखता है, comment में वजह लिखी है (mid-lightness solid पर 7:1 किसी label से संभव नहीं) | ये bug नहीं, declared सीमा है; "HC = AAA सब जगह" दावा ग़लत होगा |
| D4 | Brief: "text11/12 on bg1/2/3" | असल: **11 on 1,2 ही** (अपनी family के 3 पर नहीं); 12 on 1–5; सिर्फ़ **neutral** 11/12 हर family के 3 पर | Chromatic family के soft tint (step 3) पर उसी family का 11 text guaranteed नहीं |
| D5 | Brief: "borders advisory" | असल: step 8 border **gate है** (fail = error), advisory नहीं। सिर्फ़ disabled legibility warn-only है | Brief ग़लत; code सही दिशा में है (§6.4) |
| D6 | Brief: "focus on bg1" contract माना गया | **Focus का कोई contract है ही नहीं** validator में | असली छेद (§6.4) |
| D7 | "Semantic anchors never moved" (README/blueprint, spec C2) | Code ±5° nudge करता है | दावा अब भी झूठा है; या nudge हटाओ या दावा बदलो |
| D8 | Spec §12.2: scratch contracts 113/mode | आज 104/mode-group हिसाब से चल रहा है; spec का 113 प्रस्ताव था, लागू नहीं | प्रस्ताव और लागू में फ़र्क़ साफ़ रखो |
| D9 | Research-premium: "HC modes use AAA-grade thresholds" | आधा सच: text/non-text AAA-grade, on-solid नहीं (D3) | Premium doc में ये सीमा नहीं लिखी |
| D10 | Solver header: "solid step capped below strong-border step in light mode" | सच है, लेकिन उल्टा भी होता है: border repair solid से आगे निकल जाए तो **solid को border के पीछे खींचा जाता है** (yellow/green में) | Solid L कभी-कभी cusp से नहीं, border की मजबूरी से तय होता है — §5.6 |

---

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

## 7. हर current decision — final scorecard

| Decision | Verdict | एक लाइन वजह |
|---|---|---|
| 8 families × 12 steps × 4 modes | CORRECT | Jobs गिने हुए हैं; modes 2×2 axis सही है |
| OKLCH canonical, hex encoding | CORRECT | CSS Color 4 की दिशा |
| Per-hue cusp scan + bell normalized | CORRECT | भौतिक रूप से सही (§2.4) |
| Lightness ladder monotonic | CORRECT | Property test से बँधा |
| Ladder का आकार (किनारे/चट्टान) | WRONG | ΔEOK 0.013 से 0.28 तक, JND से नीचे steps |
| Bell: step 10 > step 9 chroma | WRONG | Radix में 9 सबसे pure; hover L से अलग करो |
| Bell 8→9 jump | PARTIALLY | बीच का रंग नहीं मिलता |
| Text chroma (light 11 C~0.12 तक) | PARTIALLY | चिल्लाता है; cap चाहिए |
| Solid cusp की तरफ़, bounds में | PARTIALLY | Bright hues brown हो जाते हैं |
| Seed lightness 45% खिंचाव | PARTIALLY | चुपचाप बदलता है; warning चाहिए |
| On-solid polarity ratio से | PARTIALLY | Red पर काला label — सही गणित, चौंकाने वाला |
| On-solid HC में 4.54 | PARTIALLY | घोषित सीमा ठीक, "AAA" दावा ग़लत होगा |
| Dark re-author, invert नहीं | CORRECT | सब बड़े systems यही करते हैं |
| Dark text ladder (11 L 0.805) | WRONG | Ratio ~11, hierarchy मरी हुई |
| HC अलग ladder + targets + gate | CORRECT | Doc पुरानी थी, code ठीक है |
| Neutral tint limits | CORRECT | C 0.005–0.025 समझदारी है |
| Semantic anchors + ±5° nudge | PARTIALLY | Nudge ठीक हो सकता है, "never moved" दावा झूठा है |
| Semantic budget 0.92 fixed | PARTIALLY | Energy कम पर floor नहीं |
| Harmony offsets | PARTIALLY | Heuristic label के साथ ठीक |
| Energy knob 0.4–1.5 | PARTIALLY | ऊपर saturate, text भी तेज़ होता है |
| Declared pair graph | CORRECT | Cross-product से ईमानदार |
| Border step 8 gate | CORRECT | Brief से आगे, 1.4.11 के हिसाब से |
| Disabled warn-only | CORRECT | WCAG exemption का सही इस्तेमाल |
| Focus contract न होना | WRONG | 2.4.7+1.4.11 का सीधा छेद |
| Placeholder contract न होना | WRONG | Exempt नहीं है, फिर भी नाम नहीं |
| Own-3 पर 11 contract न होना | WRONG | पास संयोग से है, guarantee से नहीं |
| Step 6/7 border स्थिति | PARTIALLY | Advisory/gate फ़ैसला घोषित नहीं |
| APCA core से बाहर | CORRECT | License/status की ईमानदारी |
| Numeric health score न होना | CORRECT | Unexplained weighting marketing होती |
| Pins exact, validator fail बोले | CORRECT | Gate सच में रोकता है |
| CVD/collision warning-only | CORRECT | Heuristic को law नहीं बनाया |

---

## 8. Existing research की ग़लतियाँ (जो इस round में मिलीं)

1. **color-science-spec §6.2/§11:** "104 contracts × 4 modes" — असल 208 contracts × 2 modes (D1)। Pair गिनती सही, contract गिनती ग़लत।
2. **color-science-spec §11.2 + fix #1:** "HC gate नहीं होता" — अब होता है (D2)। Spec का सबसे बड़ा fix done है पर doc में open लिखा है।
3. **color-science-spec §12.2:** 113 contracts का scratch हिसाब प्रस्ताव था; लागू 104 है — doc पढ़ने वाले को लगेगा 113 चल रहा है (D8)।
4. **research-premium §8.6:** "HC modes use AAA-grade thresholds" — on-solid की सीमा नहीं लिखी (D9)।
5. **Brief (इस task का):** "borders advisory" और "focus on bg1" और "text11 on bg3" — तीनों code से मेल नहीं खाते (D4, D5, D6)। Brief को code से sync करना होगा, वरना अगली research फिर ग़लत नींव पर खड़ी होगी।
6. **Spec §5 Radix पंक्ति:** "contrast targets APCA-based बताए जाते हैं" — सच है, पर Lc numbers (60/90) और ये कि guarantee WCAG में नहीं है, वहाँ नहीं लिखा। अब §3.1 में है।
7. **Spec §5 Tailwind/Ant/Polaris:** UNKNOWN-primary तब भी था, अब भी है — तीन rounds से pending है। Official pages direct खोलकर बंद करना चाहिए, वरना हर doc में यही line दोहराएगी।

---

## 9. Checklist

### Phase 5 — Ramp
- [x] DONE systems compare evidence के साथ: Radix, Tailwind, Material, Ant, Leonardo, Carbon, Atlassian, Polaris, Fluent, Spectrum, Primer, Open Color, Bootstrap, Apple HIG
- [x] DONE step count का फ़ैसला सबूत के साथ: 12 रखो
- [x] DONE step-role proof: Radix table से मेल, focus/placeholder छेद
- [x] DONE L curve shape: adjacent ΔEOK measure, JND से तुलना
- [x] DONE chroma bell shape: 9/10 उल्टा, 8→9 jump, text chroma
- [x] DONE solid selection: cusp bounds, bright-hue brown समस्या
- [x] DONE text solving: light ठीक, dark overshoot numbers के साथ
- [x] DONE border visibility: step 8 gate, 6/7 अधूरा
- [x] DONE dark remap प्रति hue numbers के साथ
- [x] DONE increased-contrast generation
- [x] DONE neutral tint limits measure
- [x] DONE semantic chroma floor + warning olive की तीन वजहें
- [x] DONE energy/chroma budget measure
- [x] DONE seed lightness effect measure
- [x] DONE verdict + recommended L ladder + bell प्रति mode + migration cost
- [x] DONE हर decision correct/partially/wrong (§7)

### Phase 6 — Contrast
- [x] DONE WCAG 2.2 exact thresholds, exemptions, rounding नियम
- [x] DONE APCA thresholds प्रति use case + status + license स्थिति
- [x] DONE WCAG 3 status: Working Draft, algorithm TBD
- [x] DONE text/large/UI/focus/disabled/placeholder/icon/chart/gradient/image/alpha — सबका नियम (§6.2)
- [x] DONE pair graph table guarantee/advisory/warning-only वजह के साथ (§6.4)
- [x] DONE yellow focus solving (§6.5)
- [x] DONE forced-colors, prefers-contrast, dark+increased (§6.6)
- [x] DONE 3+ seeds × light/dark measure: solid L/C, text actuals (§2)
- [ ] UNKNOWN नीचे §11 में

---

## 10. Contradictions log

| # | टकराव | स्थिति |
|---|---|---|
| C1 | "Semantic anchors never moved" बनाम code का ±5° nudge | खुला — या code बदलो या दावा (D7) |
| C2 | HC नाम बनाम on-solid 4.5 | घोषित सीमा है; "AAA" शब्द studio/marketing में आए तो टकराव बनेगा |
| C3 | Radix APCA guarantee बनाम WCAG legal gate | दोनों अपनी जगह सच; हमारा gate WCAG रहेगा |
| C4 | Material tone-difference नियम (50 ≈ 4.5) बनाम exact ratio (किनारे पर 4.48) | अंदाज़ा बनाम measure; हम measure करते हैं |
| C5 | Ladder monotonic शुद्धता बनाम warning का असली पीला | Founder फ़ैसला pending (§4.9) — research की राय: पहचान जीते |
| C6 | Ant "seed exact" बनाम हमारा "seed खींचा जाता है" | दोनों बचाव योग्य; हमारा काम चेतावनी देना है |
| C7 | Primer dimmed (जान-बूझकर कम contrast) बनाम "हर mode AA पास करे" | User choice बनाम guarantee; सीमा घोषित करके दोनों चल सकते हैं |
| C8 | APCA "WCAG 3 candidate" प्रचार बनाम WCAG 3 draft में नाम ही नहीं | Draft सच है; प्रचार पर भरोसा मत करो |
| C9 | Brief बनाम code (D4/D5/D6) | Code सच; brief sync pending |

---

## 11. UNKNOWN list

1. **Tailwind / Ant / Polaris-current / Open Color के official primary pages** इस session में direct verify नहीं हुए — दावे secondary/code तक सीमित रखे हैं।
2. **APCA license का exact current text** primary से पूरा verify नहीं हुआ — सीमा का सार लिखा है, कानूनी फ़ैसला license पढ़कर ही होगा।
3. **Recommended ladder/bell/band numbers (§5.2–5.3) heuristic प्रस्ताव हैं** — 1,000-seed property run और visual test के बिना पक्के नहीं। Adjacent ΔEOK ≥ 0.02 हर hue/mode में मिलेगा या नहीं, measure करना बाकी है।
4. **Dark chroma ×0.9 और text chroma cap (0.09/0.08)** — आराम का दावा है, user test का सबूत नहीं।
5. **Forced-colors block adapter CSS में असल में है या नहीं** — इस research में adapter code verify नहीं हुआ।
6. **Studio UI में heuristic labels** (harmony, collision, CVD threshold) हर जगह हैं या नहीं — live UI इस scope से बाहर था।
7. **CVD 0.07 / collision 15°+0.14 thresholds का primary proof** — पहले की तरह heuristic ही है।
8. **Alpha pin का composite contrast** — validator hex measure करता है; alpha pin असल bg पर कैसा दिखेगा, guarantee नहीं है। कितना बड़ा छेद है, pins के इस्तेमाल के data बिना नहीं कहा जा सकता।
9. **Chart categorical marks का 3:1** — palette है, contract नहीं; actual ratios इस round में measure नहीं हुए।

---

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
