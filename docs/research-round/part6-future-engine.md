# Part 6 — Print / P3 / HDR / Future + Engine/Test Contracts + Monorepo Verdict

> Research employee report, 2026-12-24. **Research only — इस round में कोई code
> change, restructure, deploy या push नहीं हुआ।** सिर्फ़ docs/code audit,
> `npm test` और node timing (read-only) चले हैं।
> भाषा: simple Hindi (Devanagari) + English technical terms।
> Founder का binding criterion (mid-round update): **simple file/folder
> structure जो normal frontend developer तुरंत समझे; जो complexity normal
> frontend dev follow न कर सके, वो defect है।** Simplicity top criterion है,
> adoption/library goal second.

---

## 0. सबसे पहले — verdict point-wise

1. **Print/CMYK:** अभी कोई CMYK claim नहीं है — यही सही है। Naive CMYK formula
   print proof नहीं है। असली print path सिर्फ़ ICC profile से होगा, वो भी
   future optional adapter के रूप में, core में कभी नहीं (§2.1).
2. **Display P3:** authoring strategy = **sRGB-first, P3 enhancement**।
   P3 target चुनने पर भी contrast sRGB-rendered value पर pass होना चाहिए,
   वरना sRGB screen वाले user को टूटा system मिलेगा (§2.2). एक असली bug मिला:
   solver का cusp हमेशा sRGB से निकलता है, `gamut:'display-p3'` पर भी (§1.3).
3. **HDR:** "HDR token" का कोई stable web contract आज नहीं है। CSS Color HDR
   Module Working Draft है, `dynamic-range-limit` के keywords draft में बदल
   चुके हैं। UI tokens SDR ही रहेंगे; HDR claim अभी **never** (§2.3).
4. **CSS Color 5:** spec Working Draft है, पर `color-mix()`, relative color,
   `light-dark()` browsers में ship हैं। Adopt-now / wait / never table §2.4 में है।
5. **Engine measured (इस machine, Node v24.22.1):** `buildSystem` ~32 ms/system,
   build+validate ~66–84 ms, सिर्फ़ validate ~36–38 ms, सारे 13 adapters
   ~10 ms. `npm test`: **118/118 pass, 8 files, 106 s** — property test
   1,000 seeds = 102.3 s (§1.2, §3.7).
6. **Monorepo verdict (सबसे बड़ा फैसला, §4):** CEO का lean 2-part decision
   (`packages/engine` + `apps/studio`) दिशा में सही है, पर research उससे भी
   simple structure देता है और Founder criterion पर वही जीतता है:
   **single package — root पर normal Vite React frontend (`src/` = studio),
   साथ में `lib/` = zero-dependency publishable engine (core/solver/validator/
   adapters internal folders + subpath exports, CLI उसका `bin`)।**
   कोई workspaces नहीं, कोई `packages/` नहीं, कोई `apps/` नहीं — एक
   `package.json`, एक `node_modules`, बिल्कुल normal frontend project जैसा।
   Monorepo **backend नहीं होता** — ये सिर्फ़ folder/package organization है;
   हमारा सारा code frontend/Node library है, server कहीं नहीं है (§4.1).

---

## 1. Existing audit — docs + code + measured numbers

### 1.1 Repo आज कैसा है (verified, 2026-12-24)

```
packages/core       @cse/core       zero runtime dependencies, 8 src files
packages/solver     @cse/solver     depends: core        (index.ts 974 lines)
packages/validator  @cse/validator  depends: core, solver (index.ts 672 lines)
packages/adapters   @cse/adapters   depends: core, solver (13 adapters)
packages/cli        @cse/cli        depends: सब चारों, bin: cse
apps/studio         @cse/studio     Vite + React 19, depends: चारों packages
tests/              integration + premium + property (root, vitest)
docs/               architecture.md, color-science-spec.md (765 lines), …
root package.json   private, workspaces: ["packages/*", "apps/*"], ESM
```

- हर package: `private: true`, version `0.1.0`, `exports` सिर्फ़ `"."`,
  internal deps `"*"` (workspace link), build = `tsc` → `dist/` (ESM + `.d.ts`).
- **Publish blockers आज:** सब `private: true`; किसी में `files` allowlist नहीं;
  `sideEffects` कहीं नहीं (tree-shaking का promise ही नहीं दिया गया);
  `publishConfig` नहीं; `engines` नहीं; `exports` में `./package.json` नहीं;
  scope `@cse` placeholder है (architecture.md खुद कहता है)। यानी आज कोई भी
  package publish-ready नहीं है — ये बुरा नहीं है (private-first फैसला था),
  पर publish round में ये सब एक साथ ठीक करना होगा, पाँच बार नहीं (§4.5).
- अच्छी बात: **पूरे engine में एक भी external runtime dependency नहीं है।**
  CLI भी सिर्फ़ Node builtins (`node:fs/promises`, `node:path`, `node:url`)
  + internal packages use करता है। React सिर्फ़ studio में है। ये fact §4 के
  फैसले की नींव है: zero-dependency proof सिर्फ़ core का नहीं, पूरे engine का है।
- Tests: core 28, solver 22, validator 17, adapters 14, cli 4 (grep count),
  integration 11, premium 20, property 3 — कुल run में **118 tests, 8 files**।

### 1.2 Measured numbers (अंदाज़ा नहीं, run करके)

`npm test` (2026-12-24, इस machine): **8 files, 118/118 pass, 106.19 s.**
Property test अकेला 105.4 s, उसमें 1,000-seed sweep 102.3 s, lock/pin subset
(50 systems) 3.1 s. बाकी सारे tests मिलकर ~1 s से भी कम असली काम करते हैं —
यानी suite का 99% समय property sweep है।

Node timing (dist build, 8 अलग seeds, 50 iterations average, दो runs):

| काम | Run 1 | Run 2 | मतलब |
|---|---|---|---|
| `buildSystem` only | 31.86 ms | 32.28 ms | एक पूरा system (8 families × 12 steps × 4 modes) |
| build + validate | 65.96 ms | 83.67 ms | validate fix-verification rebuilds समेत |
| validate only (cached system) | 36.12 ms | 37.61 ms | 416 pairs + diagnostics |
| सारे 13 adapters export | 10.24 ms | 9.92 ms | cached system पर |
| property sweep प्रति system | ~102 ms | — | build+validate+checks, 1,000 seeds से |

Default seed पर gates: pass 416, warn 6, fail 0; pairs 416; diagnostics 6.
Adapters सच में **13** हैं: css, tailwind, mui, dtcg, json, dataviz, material,
fluent, primer, atlassian, apple, compose, figma.

ईमानदार निष्कर्ष: engine **fast enough है CLI/export के लिए, पर studio के
slider-drag के लिए नहीं** — 66–84 ms एक frame (16.7 ms) से 4–5× ज़्यादा है।
Studio में debounce/memo ज़रूरी है, और आगे चलकर validate को lazy या
Web Worker में डालना होगा (§3.7 performance budget)।

### 1.3 Existing docs/code में मिली गलतियाँ और contradictions

1. **README stale है:** "7 files, 98 tests, ~35 s" लिखा है; सच 8 files,
   118 tests, 106 s है। (README में 13 adapters सही लिखा है।)
2. **color-science-spec.md §11 stale है:** "104 contracts, 12 adapters,
   98 tests" — सच: `defaultContracts()` = **208 contracts** (104 role
   contracts × 2 mode-groups: light+dark और HC pair), 416 pair results,
   13 adapters, 118 tests. architecture.md का "208 contracts, 416 pairs"
   सही है; spec का 104 आधा सच है।
3. **P3 cusp bug (असली code issue):** solver में `findCusp()` हमेशा
   `cappedMaxChroma(l, h, 'srgb')` call करता है — `gamut:'display-p3'`
   चुनने पर भी cusp sRGB का रहता है, जबकि step chroma cap `ctx.gamut`
   से आता है। नतीजा: P3 mode में bell का scale sRGB cusp से normalize
   होता है, cap P3 का — ramp P3 की extra जगह का पूरा फ़ायदा नहीं उठाती,
   और `meta.cusp` P3 mode में भी sRGB cusp report करता है। या तो cusp
   gamut-aware हो, या doc में साफ़ लिखा हो कि cusp हमेशा sRGB reference है।
4. **Spec §9.3 HDR source कमज़ोर है:** secondary blog
   (screentest.pro) cite है और "CSS HDR का final रूप UNKNOWN" लिखा है,
   जबकि CSS Color HDR Module का Working Draft मौजूद है
   (https://drafts.csswg.org/css-color-hdr/). UNKNOWN का सही रूप है:
   "draft है, keywords बदल चुके हैं, stable contract नहीं है" — "पता नहीं" नहीं।
5. **Publish surface अधूरा है** (§1.1) — docs में कहीं publish checklist नहीं है।
6. अच्छी बातें जो सही हैं: spec §9.1–9.2 (CMYK/ICC/Pantone सीमा, Display-P3
   vs DCI-P3) सही दिशा में हैं; core में CMYK/APCA/HCT claim नहीं है;
   studio CSS में `color-mix()` `@supports` guard के साथ use हो रहा है —
   यही सही progressive-enhancement pattern है (§2.4).

---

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
