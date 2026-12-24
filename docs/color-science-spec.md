# Color Science Specification — Color System Engine

> **Status:** Research/spec document, 2026-12-24. **Scope:** sirf ye doc file.
> Code change is document ka part nahi hai.
> **Bhasha:** simple Hindi (Roman) + English technical terms. Technical naam
> English me hi rakhe hain, kyunki code/spec me wahi naam milenge.
> **Padhne ka tareeka:** har section ke end me checklist hai —
> `[x] DONE` = is doc me cover + source diya, `[ ] UNKNOWN` = pakka jawab
> nahi mila, reason saath me likha hai. UNKNOWN ko guess se nahi bhara gaya.
>
> **Update (2026-12-24 implementation round, fix #10):** ye spec usi din
> ke research ka record hai; jahan ye `docs/color-research-final-report.md`
> se takraye, final report jeet-ta hai. Structure ab single package hai
> (`lib/` + `src/`, ek `package.json`, `packages/*`/`@cse/*` purana
> naam hai). Current numbers: **260 contracts, 520 pair results, 13
> adapters** (test count `npm test` se verify karo, yahan hardcode nahi).
> §11 audit aur §12/§13 ke kai items usi din ke fix round me band ho
> gaye — har jagah "Resolution" note laga hai; purane numbers sirf
> historical record ke roop me rakhe hain, current claim nahi hain.

## 0. Sach ka rule (evidence rule)

- **Law / measured:** physics ya standard se aaya number. Gate ban sakta hai.
- **Standard status:** W3C Recommendation, Candidate Recommendation (CR),
  Working Draft (WD), Community Group Report — ye alag-alag cheezein hain.
  Draft ko standard bolna galat hai.
- **Heuristic:** designer ka anubhav / geometry ka andaza. Useful ho sakta
  hai, par science ka law nahi. UI me "heuristic" label lagega.
- **UNKNOWN:** source nahi mila ya sources aapas me takrate hain. Reason
  likha hai, number invent nahi kiya.

Har claim-group ke saath primary source ka URL diya hai. Jahan primary
source is session me verify nahi ho paya, wahan saaf likha hai
"secondary / UNKNOWN — primary verify pending".

---

## 1. History timeline — Newton se DTCG 2025.10 tak

Simple baat: pehle light ko samjha gaya, phir aankh ko measure kiya gaya,
phir number system bana, phir screen ke liye standard bana, ab token
(file) ke liye standard ban raha hai.

| Saal | Kya hua | Engine ke liye matlab |
|---|---|---|
| 1666–1672 | Isaac Newton ne prism se white light ko spectrum me toda; white = mixture, prism rang "banata" nahi. Newton ka color circle hue angle ka purvaj hai. | Rang light ki property + observer ka jawab hai, sirf object ka label nahi. |
| 1801–1850s | Young–Helmholtz trichromatic theory: teen cone types (L/M/S). | Teen number se color match possible hai — RGB/XYZ ki neev. |
| 1853 | Hermann Grassmann ke laws: color matching linear hai — symmetry, transitivity, proportionality, additivity. Teen independent variables kaafi hain. | Matrix math valid hai; negative primary bhi mathematically chal sakta hai. |
| 1878 | Ewald Hering opponent process: red–green, blue–yellow, light–dark jode. | OKLab/Lab ke a/b axes isi soch par hain. |
| 1905 | Albert Munsell, *A Color Notation*: Hue / Value / Chroma, perceptually equal steps ki koshish. | Ramp = equal dikhne wale steps, equal number steps nahi. |
| 1913 | CIE (International Commission on Illumination) bani. | Color measurement ka global standard body. |
| 1928–1931 | Wright (10 observers) + Guild (7 observers) ke matching experiments → CIE 1931 RGB, phir linear transform se CIE XYZ + 2° standard observer. Y = luminance (V(λ)). | XYZ aaj bhi sab conversion ka beech wala station hai. |
| 1942 | MacAdam ellipses: XYZ perceptually uniform nahi hai — equal distance ≠ equal dikhne wala farak. | Sirf XYZ par ramp banana galat hoga. |
| 1963 | Pantone Matching System (PMS): spot ink library, chip number. | Print me "number = ink recipe", perceptual map nahi. |
| 1976 | CIE L*a*b* (CIELAB) + ΔE\*ab. L\* 0–100, a\* green–red, b\* blue–yellow. | Pehla bada perceptual space; blue region me hue shift iski kamzori hai. |
| 1996 / 1999 | sRGB proposal (HP + Microsoft, 1996); IEC 61966-2-1:1999 standard. BT.709 primaries, D65 white, piecewise transfer curve. | Web/screen ka default gamut. Hex ka matlab sRGB hai. |
| 2001 / 2005 | CIEDE2000 (ΔE00) formula; Sharma–Wu–Dalal implementation notes + test data (2005). | Lab distance ka corrected version; implement karna mushkil, test vectors zaroori. |
| 2020-12-23 | Björn Ottosson ne OKLab publish kiya; matrices 2021-01-25 ko higher precision se update. CAM16 se lightness/chroma fit, IPT se hue fit. | Hamara canonical model. L 0–1, a/b opponent, cube-root nonlinearity. |
| 2021–2022 | OKLab/OKLCH CSS Color 4 me aaya. CSS Color 4 = W3C **Candidate Recommendation**, finished Recommendation nahi. | Browser me `oklch()` chal sakta hai, par spec abhi CR hai — ye bolna zaroori hai. |
| 2023-10-05 | WCAG 2.2 W3C Recommendation. Contrast criteria 2.1 se unchanged. | Legal/audit gate yahi hai (Section 6). |
| 2025-10-28 | DTCG 2025.10: Format + Color + Resolver modules, **Final Community Group Report**. W3C Standard nahi, Standards Track par nahi. | Token export ka format (Section 8). Status imaandari se likhna hai. |

Sources: history survey https://arxiv.org/pdf/cs/0109116 ;
sRGB proposal http://www.w3.org/Graphics/Color/sRGB.html ;
CSS Color 4 https://www.w3.org/TR/css-color-4/ ;
WCAG 2.2 https://www.w3.org/TR/WCAG22/ ;
DTCG Resolver https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/ ;
Munsell https://www.pantone.com/media/downloads/munsell/L10_315_Defining_Color_Munsell_en.pdf
(OKLab date/fit: secondary summary https://en.wikipedia.org/wiki/Oklab —
primary Ottosson post is session me direct verify nahi hua, UNKNOWN-primary.)

### Checklist §1
- [x] DONE Newton → Grassmann → CIE 1931 → Lab 1976 → sRGB → OKLab 2020 → DTCG 2025.10
- [ ] UNKNOWN Ottosson primary post ka exact URL is session me verify nahi hua; date secondary se hai.

---

## 2. Theory laws — aankh kaise dekhti hai, UI me kya karein

### 2.1 Simultaneous contrast (Chevreul, 1839; Albers)
Ek hi gray, kaale background par halka aur safed par gehra dikhta hai.
Rang akele nahi, padosi ke saath dikhta hai; complementary hue induce hota hai.
**UI use:** swatch akela judge mat karo — hamesha asli surface par preview
do. Token pair (fg on bg) hi sach hai, akela hex nahi.
Source: https://www.britannica.com/science/color/The-perception-of-colour

### 2.2 Opponent process (Hering, 1878)
Reddish-green ya yellowish-blue ek saath nahi dikhta. Channels:
light–dark, red–green, blue–yellow.
**UI use:** Lab/OKLab ke a (green–red) aur b (blue–yellow) axes isi par
hain; interpolation in axes me karne se beech ka rang ganda (muddy) kam hota hai.
Source: https://www.britannica.com/science/color/The-perception-of-colour

### 2.3 Harmony geometry — NOTE-ONLY, law nahi
Complementary (180°), triadic (120°), analogous (±30°) jaise hue-wheel
angle ek **heuristic** hain. Koi peer-reviewed law nahi kehta ki 120°
hamesha sundar lagega; culture, context, area ratio sab badal dete hain.
**UI use:** starting point ke roop me do, label "heuristic" lagao.
Contrast/gamut/CVD gates hi pass/fail tay karenge, angle nahi.
**UNKNOWN:** harmony ka koi universal measured threshold maujood nahi —
isliye engine angle ko gate kabhi nahi banayega.

### 2.4 Weber law / JND
Farak dikhna background par nirbhar hai: ΔI/I ≈ constant. Gehre par chhota
step dikhta hai, ujale par wahi step gayab.
**UI use:** ramp steps equal number se nahi, equal *dikhne wale* farak se
banao; adjacent step ka ΔEOK kam se kam ~1 JND (0.02) se upar rakho warna
do steps ek jaise lagenge (Section 4.4, 11.3).

### 2.5 Helmholtz–Kohlrausch effect
Zyada saturated rang, same luminance wale gray se zyada bright dikhta hai,
khaas kar red/blue me.
**UI use:** WCAG ratio sirf luminance dekhta hai, isliye saturated blue/red
text ratio pass karke bhi "chillata" hua lag sakta hai, aur saturated
rang luminance se zyada dhyaan kheenchta hai. Solid step par chroma
budget isiliye cap karna padta hai; ratio pass = readable, par
"comfortable" ki guarantee nahi.
Source (secondary): https://colorsift.com/articles/helmholtz-kohlrausch-effect-saturated-ui-colors-brightness

### 2.6 Extra effects jo ramp ko bigaadte hain
- **Abney effect:** white milane se hue shift hota hai.
- **Bezold–Brücke:** intensity badhne se hue blue/yellow ki taraf shift.
- **Hunt effect:** zyada roshni me colorfulness badhti hai.
- **Purkinje shift:** kam roshni me blue/green zyada bright lagte hain.
**UI use:** hue ko har step par bilkul constant rakhna bhi ek choice hai,
nature ka law nahi; dark mode me chroma/lightness dobara author karo,
invert mat karo.
Source: https://www.britannica.com/science/color/The-perception-of-colour

### Checklist §2
- [x] DONE simultaneous contrast, opponent, Weber, Helmholtz–Kohlrausch + UI use
- [x] DONE harmony geometry note-only/heuristic label ke saath
- [ ] UNKNOWN harmony ka measured universal threshold — exist hi nahi karta, gate nahi banega.

---

## 3. Units encyclopedia — har unit, simple matlab

### 3.1 Physics units (light khud)
| Unit | Matlab | Example |
|---|---|---|
| Wavelength λ (nm) | Ek wave ki lambai. Visible ≈ 380–700 nm (boundary observer par nirbhar, hard line nahi). | 450 nm ≈ blue, 555 nm ≈ green (photopic peak ke paas), 650 nm ≈ red |
| Frequency f (THz) | f = c/λ. | 555 nm → 540.2 THz |
| Photon energy E (eV) | E = hf = hc/λ. | 450 nm → 2.755 eV; 650 nm → 1.907 eV |

Note: screen ka rang ek wavelength nahi hota; RGB mixture spectrum banata
hai jo aankh ko waisa *lagta* hai (metamerism). Isliye UI color ko nm me
bolna aam taur par galat hai — dominant wavelength sirf kuch colors ki hoti hai.

### 3.2 Screen / device units
| System | Components | Range | Sach / kamzori |
|---|---|---|---|
| sRGB hex `#RRGGBB` | gamma-encoded R,G,B | 0–255 each | Storage/encoding hai, sochne ka space nahi. `#808080` aadhi roshni nahi hai. |
| Linear RGB | gamma hataya hua R,G,B | 0–1 (bahar bhi ja sakta hai) | Asli light ki matra; saara math yahin hota hai. |
| HSL | Hue°, Saturation%, Lightness% | H 0–360 | Geometry hai, perception nahi. HSL L=50% yellow aur blue ek jaise bright nahi dikhte. |
| HSV/HSB | Hue, Saturation, Value | — | Picker ke liye theek, ramp ke liye nahi. Ant algorithm isi par hai (§5). |
| HWB | Hue, Whiteness, Blackness | W+B ≥ 100% = gray | CSS Color 4 me hai; ramp science nahi. |
| Alpha | opacity | 0–1 | Alpha akela rang nahi; neeche wale bg ke saath composite hota hai (§4.5). Contrast hamesha composited color par measure karo. |

Source: https://www.w3.org/TR/css-color-4/

### 3.3 Colorimetric / perceptual units
| System | Components | White point | Use |
|---|---|---|---|
| CIE XYZ | X,Y,Z tristimulus; Y = luminance | illuminant ke saath | Sab conversion ka beech station. |
| xyY | x=X/(X+Y+Z), y=Y/(X+Y+Z), Y | — | Chromaticity diagram; gamut triangle yahin banta hai. |
| CIELAB L\*a\*b\* | L\* 0–100, a\* green–red, b\* blue–yellow | CSS me D50 | Print/industrial ΔE. Blue me hue shift kamzori. |
| CIELCH | L\*, C\*=√(a²+b²), h=atan2(b,a) | D50 (CSS) | Lab ka polar roop. |
| OKLab | L 0–1, a green–red, b blue–yellow | D65 | **Canonical model.** Equal step ≈ equal dikhne wala farak. |
| OKLCH | L, C=√(a²+b²), h° | D65 | Ramp authoring: L = lightness, C = rang ki taakat, h = hue family. C ki koi fixed max nahi; gamut par nirbhar (~0.37 se neeche practical). |
| HCT | Hue (CAM16), Chroma (CAM16), Tone (= L\*) | — | Material 3 ka space. Tone difference se contrast ka andaza. Core me nahi, optional module (§5, §11). |
| Munsell HVC | Hue (10 families), Value 0–10, Chroma 0–~20+ | — | Notation `5R 4/14`. Physical chips / soil / paint. Screen conversion renotation table se approx. |

Sources: https://www.w3.org/TR/css-color-4/ ;
https://m3.material.io/blog/science-of-color-design ;
https://www.pantone.com/media/downloads/munsell/L10_315_Defining_Color_Munsell_en.pdf

### 3.4 Print units
| System | Matlab | Sach |
|---|---|---|
| CMYK | Cyan, Magenta, Yellow, Key(black) ink % | Subtractive. Bina ICC profile + paper + press ke, CMYK number ka koi fixed matlab nahi. Naive formula (§4.6) sirf andaza hai, print proof nahi. |
| Pantone / PMS | Spot ink ka library number + suffix (C=coated, U=uncoated) | Number perceptual position nahi batata; printer chip match karta hai. Proprietary library hai — engine Pantone number invent/match claim nahi karega. |
| ICC profile | Device ↔ PCS (XYZ/Lab) ka translator | Asli print path yahi hai. Profile nahi to CMYK claim nahi. |

### 3.5 Difference / contrast units
| Unit | Formula ka saar | Threshold ka sach |
|---|---|---|
| ΔE76 (ΔE\*ab) | Lab me Euclidean distance | Simple, par saturated colors me farak zyada batata hai. |
| ΔE00 (CIEDE2000) | Lab distance + lightness/chroma/hue weighting + blue rotation term | Print tolerance ka standard; metric nahi hai (triangle inequality fail), implement mushkil. |
| ΔEOK | OKLab me Euclidean distance | CSS gamut mapping ka JND = **0.02**. Scale Lab se ~100× chhoti hai — ΔE00 ke number se mix mat karo. |
| Relative luminance L | 0.2126R+0.7152G+0.0722B (linear) | 0 (black) – 1 (white). WCAG ki neev. |
| Contrast ratio | (L1+0.05)/(L2+0.05) | 1:1 – 21:1. Symmetric hai (fg/bg ulta karne se same). |
| APCA Lc | Signed lightness contrast, font size/weight ke saath | **Advisory only.** WCAG 2.2 ka part nahi, WCAG 3 ne algorithm chuna nahi, license web-content tak seemit. Gate kabhi nahi (§6.4). |

Sources: https://www.w3.org/TR/css-color-4/ ; https://www.w3.org/TR/WCAG22/ ;
https://git.apcacontrast.com/documentation/minimum_compliance.html

### Checklist §3
- [x] DONE wavelength/frequency/photon, RGB/linear, HSL/HSV/HWB, XYZ/xyY, Lab/LCh, OKLab/OKLCH, HCT, Munsell, CMYK, Pantone note, alpha, ΔE76/00/OK, luminance, contrast, APCA Lc
- [ ] UNKNOWN Pantone ke exact current library count/values — proprietary, is session me primary verify nahi; engine claim nahi karega.

---

## 4. Formulas — numeric example ke saath

Saare numeric example is doc ke liye compute kiye gaye hain; formula
source har group ke saath hai.

### 4.1 Gamma (sRGB transfer function)
```
decode (encoded c → linear):  c ≤ 0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4
encode (linear c → encoded):  c ≤ 0.0031308 ? 12.92c : 1.055·c^(1/2.4) − 0.055
```
Example: byte 128 → c=0.5020 encoded, par linear sirf **0.2159**.
Ulta: linear 0.5 (aadhi roshni) → encoded **0.7354** ≈ byte 188.
**Seekh:** `#808080` aadha ujala nahi hai; bina decode kiye average/mix
karna galat rang deta hai. Display-P3 bhi yahi curve use karta hai.
Source: https://www.w3.org/TR/css-color-4/

### 4.2 OKLab matrix (linear sRGB → OKLab)
```
l = 0.4122214708·R + 0.5363325363·G + 0.0514459929·B
m = 0.2119034982·R + 0.6806995451·G + 0.1073969566·B
s = 0.0883024619·R + 0.2817188376·G + 0.6299787005·B
l′=∛l, m′=∛m, s′=∛s
L = 0.2104542553·l′ + 0.7936177850·m′ − 0.0040720468·s′
a = 1.9779984951·l′ − 2.4285922050·m′ + 0.4505937099·s′
b = 0.0259040371·l′ + 0.7827717662·m′ − 0.8086757660·s′
```
Example: `#FF0000` → OKLab (0.6280, 0.2249, 0.1258) →
OKLCH `oklch(0.628 0.2577 29.23)`. `#808080` → L 0.5999, C 0.
Inverse matrices `docs/research-notes.md` §1.2 me hain; pre-2021 stale
constants use mat karo.
Source: https://www.w3.org/TR/css-color-4/

### 4.3 Contrast ratio — 21:1 kahan se aaya
```
L = 0.2126·Rlin + 0.7152·Glin + 0.0722·Blin
ratio = (Llighter + 0.05) / (Ldarker + 0.05)
```
Example: black L=0, white L=1 → (1.05)/(0.05) = **21:1** (maximum).
`#767676` on white: L=0.1812 → **4.542:1 PASS** (AA normal 4.5).
`#777777` on white: L=0.1845 → **4.478:1 FAIL**.
Ek byte ka farak pass/fail badal deta hai; **rounding up mana hai** —
4.499:1 bhi fail hai. Isliye solver margin (+0.04) ke saath repair karta hai.
Source: https://www.w3.org/TR/WCAG22/

### 4.4 ΔEOK aur JND 0.02
```
ΔEOK = √((L1−L2)² + (a1−a2)² + (b1−b2)²)
```
Example: pure red vs pure green OKLab distance ≈ **0.520** (≈26 JND —
bahut bada farak). JND 0.02 ka matlab: isse chhota farak aam taur par
dikhta nahi. Engine uses: (1) gamut mapping acceptance, (2) adjacent
ramp step kam se kam ~0.02 alag ho, (3) CVD confusion warning isse kai
guna upar rakho (§7) kyunki "dikhta hai" ≠ "turant pehchana jata hai".
Source: https://www.w3.org/TR/css-color-4/

### 4.5 Alpha compositing
```
out = α·fg + (1−α)·bg     (Porter-Duff source-over; formula space-neutral hai)
```
Example: 50% black over white — encoded average = 0.5 (`#808080`),
linear composite encode karne par = 0.735 (`#BCBCBC` ke paas).
**Correction (final report §12/audit):** "linear sahi, encoded purana
vyavhaar" galat tha. Porter-Duff space-neutral hai — jis space me values
hain, usi me sahi hai; result space ke hisaab se badalta hai. Browser
gamma-encoded sRGB me composite karta hai, isliye engine bhi wahi karta
hai (`compositeOver`); ye ek documented choice hai, correctness claim
nahi.
**Seekh:** alpha token ka contrast bg ke bina bola hi nahi ja sakta;
validator composited color par measure karega, alpha value par nahi.

### 4.6 Naive CMYK (sirf andaza, print claim nahi)
```
K = 1 − max(R,G,B);  C = (1−R−K)/(1−K)  (M, Y isi tarah; K=1 par sab 0)
```
Example: `#FF0000` → C0 M100 Y100 K0. Asli press par ye number paper/ink
se badal jayega. ICC profile ke bina engine CMYK export ko "approx"
label dega ya dega hi nahi (§9).

### 4.7 Gamut mapping (CSS Color 4 algorithm)
Authored OKLCH screen ke bahar ho to: L aur h pakdo, C binary-search se
ghatao; channel-clipped color agar ΔEOK < JND 0.02 ke andar hai to wahi
accept karo. Result pure chroma-reduction nahi hai — JND/clip acceptance
L/h ko halka sa shift kar sakta hai, ye jaan-bujh kar hai taaki chroma
zyada na mare.
Example (`research-notes.md` §1.9): `oklch(0.70 0.40 150)` sRGB me map
hoke `#00C248`; sirf clip karte to `#00D600` (hue/lightness bigda hua).
**Seekh:** hex hamesha gamut-mapped rendered value hai; badge batayega
ki authored color sRGB ke andar tha, P3-only tha, ya bahar.
Source: https://www.w3.org/TR/css-color-4/

### Checklist §4
- [x] DONE gamma, OKLab matrix, contrast 21:1, ΔEOK JND 0.02, gamut mapping, alpha, naive CMYK — sab numeric example ke saath
- [ ] UNKNOWN ΔE00 ka full formula yahan reproduce nahi kiya — Sharma test vectors ke bina likhna galti ka risk hai; jab implement ho, test data ke saath aayega (§10).

---

## 5. Ramp science — bade systems ka compare

Ramp = ek hue family ke steps. Asli sawal teen hain: steps kitne, har
step ka kaam kya, aur guarantee kis pair par hai.

| System | Steps / structure | Generation ka tareeka | Guarantee / seekh |
|---|---|---|---|
| **Radix Colors** | 12 steps: 1–2 bg, 3–5 component, 6–8 border, 9–10 solid, 11–12 text; light/dark/alpha/P3 variants | Hand-tuned scales; contrast targets APCA-based bataye jate hain | Har step ka documented kaam; text steps bg steps ke against guaranteed. **Hamari 12-step jobs yahin se hain.** |
| **Tailwind CSS v4** | 11 steps (50–950), bahut si families | Default palette OKLCH me redefine; `@theme --color-*` tokens | Utility naming mazboot, par step-pair contrast guarantee documented nahi — rang chunna user ki zimmedari. Dark palette auto nahi, `dark:` variant se chunna padta hai. |
| **Material 3** | 5 tonal palettes (+error), tones 0–100, ~26+ roles | Seed → HCT → tonal palettes → role mapping (light primary tone 40, dark 80) | Har fill role ke saath `on-` role pair; tone difference se contrast. Role-pair soch sabse mazboot seekh hai. |
| **Ant Design** | 10 steps, step 6 = main color | HSV/HSB hue-rotation algorithm (light steps hue +10° taraf, dark −4° taraf — secondary sources) | Seed exact rehta hai (step 6), par HSV perceptual nahi; pair guarantee kamzor. Primary docs is session me verify nahi — UNKNOWN-primary. |
| **Adobe Leonardo** | User ke ratios jitne steps | Contrast ratio **input** hai: background + target ratios [3, 4.5, 7] → colors solve hote hain; interpolation space chun sakte ho (LCH/OKLCH…) | "Audit baad me" ki jagah "contrast pehle" — hamara solver isi soch ka hai, roles/modes/adapters ke saath. |
| **IBM Carbon** | Palette steps (10–100) + semantic tokens; 4 themes (white, g10, g90, g100); layering tokens -00…-03 | Token remapping per theme; layer model | Ek hi token, theme badalte hi value badli. Layering (surface ke upar surface) explicit hai — hamare step 1–5 se milta-julta, par Carbon layer ko naam deta hai. |
| **Atlassian** | Palette + token grammar `color.property.role.emphasis.state` | Meaning se chuno, look se nahi; emphasis subtlest→boldest; states hovered/pressed/selected/focused | Naming grammar sabse saaf hai. Chart tokens alag, categorical sequence fixed, 5–6 se zyada chart color mana. |
| **Shopify Polaris** | Private palette (10 shades/hue) → alias tokens `--p-color-[element]-[role]-[variant]-[state]` | Palette tokens direct use mana; alias hi public API | Private primitive / public alias ka separation — hamare DTCG alias layer jaisa. (v11 archive source; current version UNKNOWN.) |
| **Microsoft Fluent 2** | Global ramp → alias tokens → component tokens | Components sirf alias consume karte hain; light/dark/HC/brand alias remap se | Teen-layer token architecture ka reference. Global value component me kabhi nahi. |
| **Adobe Spectrum** | Palette 100–1600 scale, semantic alias upar; light/dark/wireframe sets | Ek token source, theme sets alag values, naam same | Badi scale (16 steps) pro tools ke liye; wireframe theme ek alag mode ki misaal hai. |
| **GitHub Primer** | Base scales 0–13 (neutral) → functional tokens (`fgColor/bgColor/borderColor`) → component tokens; 9 themes | Base direct use mana; functional hi API; themes: light/dark/dimmed/HC/colorblind/tritanopia | **Mode list sabse aage hai** — CVD themes aur HC themes first-class hain, hamare 4 modes se zyada. HC goal ~7:1. |

Sources: https://www.radix-ui.com/colors ;
https://m3.material.io/styles/color/system/how-the-system-works ;
https://github.com/adobe/leonardo/blob/main/skills/leonardo-colors/SKILL.md ;
https://www.carbondesignsystem.com/building-blocks/foundations/color/guidelines ;
https://atlassian.design/foundations/color ;
https://atlassian.design/foundations/color/data-visualization-color ;
https://github.com/shopify/polaris-react-archive/blob/HEAD/polaris.shopify.com/content/previous-releases/version-11-color.mdx ;
https://fluent2.microsoft.design/color-tokens ;
https://opensource.adobe.com/spectrum-web-components/tools/theme ;
https://primer.style/product/getting-started/foundations/color-usage/
(Tailwind/Ant: secondary sources only is session me — official page
verify pending, isliye unke daave upar seemit rakhe hain.)

**Ramp science ke pakke niyam (sab systems se nikle):**
1. Step ka **kaam** pehle, number baad me (Radix/Material/Primer).
2. Guarantee **pair** par hoti hai, akele step par nahi (Material on-, Leonardo ratio).
3. Dark mode **dobara author** hota hai, invert nahi (sab bade systems).
4. Primitive private, semantic/alias public (Polaris/Fluent/Primer).
5. Hue ke hisaab se gamut cusp alag hai — yellow halka peak, blue gehra;
   ek hi lightness/chroma curve sab hue par copy karna galat hai.

### Checklist §5
- [x] DONE Radix/Tailwind/Material/Ant/Leonardo/Carbon/Atlassian/Polaris/Fluent/Spectrum/Primer table
- [ ] UNKNOWN Tailwind + Ant + Polaris-current ke official primary page is session me verify nahi hue; daave secondary tak seemit hain.

---

## 6. Contrast / accessibility contracts — WCAG 2.2

### 6.1 Pakke thresholds (gate)
| Criterion | Level | Requirement |
|---|---|---|
| 1.4.3 Contrast (Minimum) | AA | Normal text **4.5:1**; large text (≥18pt, ya ≥14pt bold ≈ 24px / 18.66px bold) **3:1** |
| 1.4.6 Contrast (Enhanced) | AAA | Normal **7:1**; large **4.5:1** |
| 1.4.11 Non-text Contrast | AA | UI component ki pehchan/state, essential graphics: adjacent colors ke against **3:1** |
| 1.4.1 Use of Color | A | Rang **akela** signal kabhi nahi — icon, label, underline, pattern saath me |
| 2.5.8 Target Size (Minimum) | AA | Pointer target **24×24 CSS px** ya spacing exception; 2.5.5 AAA = 44×44. (Color engine ka kaam nahi, par studio UI ka contract hai.) |

Exemptions (exact scope): inactive UI component ka text, pure decoration,
logotype — inpar contrast requirement nahi. **Placeholder text exempt
nahi hai.** Disabled = legibility warning, gate fail nahi.
Rounding: ratio round up nahi hota; 4.499:1 fail hai.
Source: https://www.w3.org/TR/WCAG22/

### 6.2 Declared pair graph (engine contract)
Guarantee sirf un pairs par hai jo declare kiye gaye hain. "Sab × sab"
cross-product bewajah hai aur jhooti guarantee deta hai. Har role contract
batata hai: foreground token, background token, min ratio, kind
(text/large/non-text/legibility), modes, state.
Current system (2026-12-24 fix round ke baad): **260 contracts, 520
pair results** — 130 contracts per mode group (normal/HC) × 2 groups,
har contract apne 2 modes me check hota hai. Isme step11-on-own-3,
focus ring (primary-8 on neutral 1/2 + primary 3), placeholder
(neutral-11 on neutral 1/3, exempt nahi), aur decorative border
advisory floors (step6/7, warning-only) shaamil hain. HC: text 7.0,
non-text 4.5, on-solid large-text 4.5 (mid-lightness solid kisi label
ke against 7:1 nahi de sakta). Purana 104/416 number §11 me historical
audit ke roop me hai. Scratch numbers §12 me hain.

### 6.3 Not-color-alone contract
- Error = red border + icon + text message. Sirf red border fail hai (1.4.1).
- Link paragraph ke andar = underline, ya surrounding text se 3:1 + hover/focus par underline.
- Chart series = rang + label/pattern/shape.
- Semantic family (success/danger…) hamesha icon/label ke saath ship hogi;
  validator CVD confusion warning dega (§7), par design rule yehi hai.

### 6.4 APCA — advisory only, kabhi gate nahi
APCA Lc signed hota hai (dark-on-light positive, light-on-dark negative),
font size/weight ke saath guidance deta hai (body ~Lc 75–90). Lekin:
WCAG 2.2 ka part nahi; WCAG 3 Working Draft me contrast algorithm
"yet to be determined" hai; license web content / self-illuminated
display tak seemit hai, medical/safety/aerospace jaise use bina written
license mana hain; trademark/compliance naming rules hain.
**Contract:** APCA agar aaye to alag optional advisory package me, license
note ke saath. Koi gate, score ya "WCAG 3 compliant" claim APCA par nahi.
Source: https://git.apcacontrast.com/documentation/minimum_compliance.html

### Checklist §6
- [x] DONE AA/AAA/non-text/not-color-alone/target-size note, exemptions, pair graph, APCA advisory
- [ ] UNKNOWN WCAG 3 ka final contrast algorithm — draft me TBD hai, isliye koi claim nahi.

---

## 7. CVD (color vision deficiency) + data-viz rules

### 7.1 Types — simple matlab
| Type | Cone | Asar |
|---|---|---|
| Protanopia / protanomaly | L cone absent / shifted | Red–green confusion; red gehra bhi lagta hai |
| Deuteranopia / deuteranomaly | M cone absent / shifted | Red–green confusion (sabse aam) |
| Tritanopia / tritanomaly | S cone absent / shifted | Blue–yellow confusion; bahut rare, aksar acquired |
| Achromatopsia | koi cone kaam nahi | Sirf lightness; bahut rare |

`-opia` = cone absent (dichromacy), `-omaly` = cone shifted (anomalous
trichromacy, severity 0–1). Simulation diagnosis nahi hai.

### 7.2 Models — kaunsa, kab, kitna bharosa
| Model | Tareeka | Bharosa / seema |
|---|---|---|
| Brettel–Viénot–Mollon 1997 | LMS space me do half-planes par projection; anchors 475/575 nm (protan/deutan), 485/660 nm (tritan) | Dichromacy ka reference. Severity dial nahi. Tritan anchor ek acquired case par based — data patla hai. |
| Viénot–Brettel–Mollon 1999 | Ek plane / ek matrix | Sirf protan/deutan ke liye valid; **tritan ke liye single matrix galat hai.** |
| Machado–Oliveira–Fernandes 2009 | Cone sensitivity shift; severity 0.0–1.0 step 0.1, har type 11 matrices, **linear RGB** par | Severity dial milta hai. Authors khud tritanopia model karne ka daava nahi karte — tritan output approximate label hoga. Gamma-encoded RGB par matrix lagana aam galti hai. |

**Engine contract:** core = Machado severity matrices (apni
implementation, citation ke saath), linear RGB par. Tritan = approximate
label. Intermediate severity tabhi jab matrices primary source se
transcribe + test hon; aadha interpolate karke "exact" nahi bolenge.
Wickline-type rounded matrices core me kabhi nahi (provenance murky).
Sources: `docs/research-notes.md` §3;
https://github.com/DaltonLens/DaltonLens-Python (MIT reference implementation)

### 7.3 CVD gate contract
- Semantic solids (success/warning/danger/info) ke har pair ko protan/
  deutan/tritan simulate karke ΔEOK measure karo.
- Threshold ek **heuristic** hai, law nahi: current 0.07 (≈3.5 JND) —
  "dikhta hai" se upar, "turant alag pehchana jata hai" ke liye rakha hai.
  Is number ka koi primary-source proof nahi; doc/UI me heuristic likho.
- Warning mile to fix rang badalna hi nahi — icon/label (§6.3) pehla fix hai.

### 7.4 Data-viz palette rules
| Palette type | Kab | Niyam |
|---|---|---|
| Categorical (qualitative) | Alag-alag groups, koi order nahi | Max **5–7** rang ek chart me (Atlassian 5–6 kehta hai); zyada hon to group/facet/small multiples. Engine default **7 series** hai; har mark background ke against ≥3:1, separation/background `passes` flags export me surfaced hote hain (`passes=false` chhupa nahi). Lightness bands (halka farak) CVD-safety ke liye barabar-lightness se behtar hain (final report §8) — "takreeban barabar" wali purani salah superseded hai. Sequence fixed rakho, har chart me order mat badlo. **Sequential/diverging palette engine me provided nahi hai** — rules yahan hain, exact ladder nahi, isliye adapter `notProvided` me saaf kehta hai, invent nahi karta. |
| Sequential | Low → high order | Lightness **monotonic** hona hi chahiye; single-hue ya perceptually uniform multi-hue (viridis family). Rainbow palette mana — order jhootha dikhta hai, CVD me tootta hai. |
| Diverging | Meaningful midpoint (zero/target) ke dono taraf | Midpoint neutral (halka gray/cream) aur asli value par anchored; dono arms ke perceptual steps barabar; red–green diverging avoid karo, blue–orange / purple–orange behtar. Midpoint nahi hai to diverging palette galat hai. |

Sab chart marks ko background ke against 3:1 (1.4.11) chahiye; marks ka
aapas me 3:1 zaroori nahi (Atlassian bhi yahi kehta hai) — pehchan
label/pattern se aayegi.
Source: https://atlassian.design/foundations/color/data-visualization-color

### Checklist §7
- [x] DONE CVD types, Brettel/Viénot/Machado models + seema, categorical/sequential/diverging rules
- [ ] UNKNOWN CVD confusion threshold (0.07) ka primary proof nahi — heuristic hai, aise hi label hoga.
- [ ] UNKNOWN Machado intermediate severity (0.1–0.9) matrices primary se transcribe pending.

---

## 8. Token exports — DTCG, MUI, Tailwind, CSS vars

### 8.1 DTCG 2025.10 (Format + Color + Resolver)
Status: **Final Community Group Report (2025-10-28), W3C Standard nahi.**
- **Format:** token = `$value` wala JSON object; `$type` token par ya
  parent group se inherit; `$description`, `$deprecated`, `$extensions`,
  `$extends`, `$root`. Naam `$` se shuru nahi, `{ } .` nahi.
- **Color:** `$value` object hai, string nahi:
  `{"colorSpace":"oklch","components":[L,C,H],"alpha":1,"hex":"#rrggbb"}`.
  14 color spaces (`srgb`, `srgb-linear`, `hsl`, `hwb`, `lab`, `lch`,
  `oklab`, `oklch`, `display-p3`, `a98-rgb`, `prophoto-rgb`, `rec2020`,
  `xyz-d65`, `xyz-d50`). `hex` optional 6-digit sRGB fallback hai.
  Components me `"none"` = missing/powerless (jaise achromatic hue).
- **Alias:** `"$value": "{color.primary.9}"` — value copy nahi, reference.
  Chain chalti hai, cycle error hai. `$ref` JSON Pointer form bhi hai,
  tool support patla hai — emit curly-brace form.
- **Resolver:** `.resolver.json` — `sets` (hamesha), `modifiers`
  (light/dark/HC/brand jaise contexts), `resolutionOrder` (baad wala
  jeet-ta hai). Output = contexts ka cross-product.
- **Sach:** resolver + color-object tool support abhi uneven hai.
  Isliye flat per-mode files bhi emit karo; sirf resolver par bharosa mat karo.
- **UNKNOWN / contradiction:** Resolver `version` value par sources
  takrate hain (`2025.10` vs `2025-10-01` vs `2025-11-01`).
  Current system `2025.10` emit karta hai; release se pehle schema se
  re-verify zaroori hai (§13 contradictions log).
Sources: https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/ ;
https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/

### 8.2 MUI adapter
- Shape: `palette.primary/secondary/error/warning/info/success`
  har ek `{main, light, dark, contrastText}`; `grey` scale;
  `text {primary, secondary, disabled}`; `background {default, paper}`;
  `divider`; `action {...}`. Alpha wale hisse (text/action/divider)
  MUI ke official alpha values se `rgba()` me aate hain.
- **Founder decision (binding):** hex `colors.json` hi jayega,
  `nativeColor` abhi nahi — jab display-p3 ya external CSS-variable
  colors ki asli zaroorat aaye tabhi. Wide-gamut rang gamut-mapped sRGB
  hex banega, loss label ke saath.
- MUI `cssVariables` on hai to `theme.vars` use hota hai; native color
  mode me MUI `color-mix()`/relative color use karta hai aur oklch/
  display-p3 support karta hai — ye jaankari hai, abhi ka decision nahi.
Source: https://mui.com/material-ui/customization/css-theme-variables/native-color/

### 8.3 Tailwind v4 adapter
- `@theme { --color-primary-500: oklch(...); }` — `--color-*` namespace
  se `bg-/text-/border-/ring-` utilities banti hain, variable bhi emit hota hai.
- Value dusre var ko reference kare to `@theme inline`.
- Dark/HC: same variable naam, `[data-theme]` selector ke neeche remap —
  utility class nahi badalti. Adapter `@custom-variant dark` bhi emit
  karta hai taaki Tailwind ka `dark:` variant usi `data-theme` switch
  se bandha rahe. Canonical semantic tokens CSS adapter wale hi hain
  (`background` = neutral-1, `surface` = neutral-2, …).
- **UNKNOWN-primary:** official Tailwind docs page is session me direct
  verify nahi hua (secondary sources se shape confirm hai); adapter
  release se pehle official docs se re-check.

### 8.4 CSS variables (native format)
```css
:root { --color-primary-9: oklch(0.55 0.18 260); --color-primary-on-solid: oklch(0.99 0.01 260); }
[data-theme="dark"] { --color-primary-9: oklch(0.72 0.15 260); }
```
Niyam: naam role se (`primary-9`, `text`, `surface`), value OKLCH;
hex fallback pehle line me jahan purana browser chahiye. Alpha variant
alag token hoga, `opacity` hack nahi (§11 fix list).

### 8.5 Baaki adapters — honesty label
Material/Fluent/Primer/Atlassian/Apple = **mapping only** (hamare solved
roles unke naamon me bhare gaye hain; unki native generation nahi).
Figma = official import path DTCG JSON hai; "variables-shaped JSON"
ko Figma format mat bolo, loss report do. Compose = sRGB hex lossy hai,
P3 chahiye to float + DisplayP3 form.

### Checklist §8
- [x] DONE DTCG format/color/resolver, MUI, Tailwind, CSS vars, mapping honesty
- [ ] UNKNOWN DTCG resolver `version` exact value (contradiction, §13); Tailwind official docs re-verify pending.

---

## 9. Print, P3, HDR, future CSS

### 9.1 Print / CMYK
- Screen rang (additive, light) aur print rang (subtractive, ink+paper)
  alag gamut hain; kuch screen rang print me ban hi nahi sakte, kuch
  print rang screen par nahi dikhte.
- Asli path: OKLCH → XYZ/Lab → **ICC profile** (press + paper) → CMYK.
  Profile nahi to CMYK number andaza hai; engine ya to approx label dega
  ya CMYK claim karega hi nahi. Current system: koi CMYK claim nahi — sahi.
- Pantone spot color chahiye to wo alag physical library hai; engine
  nearest-match ka daava bina licensed data ke nahi karega.

### 9.2 Display-P3
- P3 primaries: R(0.680,0.320) G(0.265,0.690) B(0.150,0.060).
  **Display-P3** = P3 primaries + D65 white + sRGB transfer curve.
  **DCI-P3** (cinema) = wahi primaries + DCI white + gamma 2.6 — dono
  ek nahi hain, naam mila kar galti mat karo.
- P3 sRGB se bada gamut hai, khaas kar green/red me. Authored color P3
  me hai par sRGB me nahi, to badge "P3-only" aur hex gamut-mapped —
  dono sach ek saath bolo.
- CSS me: `color(display-p3 r g b)` + `@media (color-gamut: p3)` fallback pattern.

### 9.3 HDR
- HDR = zyada luminance range + wide gamut. PQ (ST 2084 / BT.2100)
  absolute luminance 0–10,000 cd/m² encode karta hai; HLG relative hai.
  Rec.2020 primaries container hain, asli mastering aksar P3-D65 volume
  ke andar hoti hai.
- UI tokens ke liye matlab: SDR token values HDR display par tone-map
  hongi; "HDR token" ka koi pakka web standard contract abhi engine ke
  paas nahi hai. **UNKNOWN:** CSS HDR color ka final standard roop —
  isliye HDR claim abhi nahi, sirf P3 badge tak.
Sources (secondary): https://screentest.pro/articles/srgb-p3-hdr-explained/ ;
CSS Color 4 https://www.w3.org/TR/css-color-4/

### 9.4 CSS Color 5 — draft status, imaandari se
CSS Color 5 = W3C **Working Draft**. Features: `color-mix()`,
relative color syntax (`oklch(from …)`), `light-dark()`,
`contrast-color()`, `device-cmyk()`. Kuch features browsers me ship ho
chuke hain, par spec draft hai — badal sakta hai.
**Contract:** Color 5 features progressive enhancement hain, core claim
kabhi nahi. Engine ka math Color 4 par khada hai; export me
`color-mix()` aaye to fallback value saath do.
Source: https://drafts.csswg.org/css-color-5/

### Checklist §9
- [x] DONE CMYK/ICC/Pantone seema, Display-P3 vs DCI-P3, HDR PQ/HLG, CSS Color 5 draft status
- [ ] UNKNOWN CSS HDR token contract ka final standard roop; CMYK bina ICC profile ke koi pakka number nahi.

---

## 10. Engine test contracts — proof kaise milega

Green build proof nahi hai. Har daava test se bandha hoga:

### 10.1 Golden vectors (known jawab)
- CSS Color 4 spec examples se literal vectors transcribe karo
  (`#FF0000 → oklch(0.628 0.2577 29.23)` jaise), tolerance ke saath.
  **Current gap:** vectors spec matrices se compute kiye gaye hain,
  spec-text se literal transcribe pending hai — tab tak "spec golden
  vectors" claim mana hai (README me ye sach likha hai, sahi hai).
- ΔE00 aaye to Sharma–Wu–Dalal test data ke saath; bina uske ship nahi.
- CVD matrices ke test vectors paper/thesis values se.

### 10.2 Property tests (hazaaron seeds)
Har random seed/config par ye hamesha sach hona chahiye:
1. Lightness ladder strictly monotonic (light descending, dark ascending).
2. Declared pairs par zero gate fail (pin-free configs me).
3. Gamut badge sach: badge "in sRGB" hai to rendered hex authored se
   ΔEOK ≤ 0.02 ke andar.
4. Lock/pin invariance: pin exact rehta hai, locked hue nahi hilta.
5. Round-trip: hex → OKLCH → hex ΔEOK ~0 (quantization tolerance ke saath);
   token export → parse back = wahi system, loss jahan hai wahan reported.
6. Determinism: same config/code = same system, har baar.
Scale: 1,000 seeds per PR, 10,000 nightly. Failure seed+config ke saath
report hoga, assertion kamzor karke chup nahi karaya jayega.

### 10.3 Gate-fail proof (gate sach me rokta hai?)
- Ek jaan-bujh kar toda hua system (pin se contrast bigaado) validator
  me daalo — gate **fail** hona chahiye, diagnostic me metric vs
  threshold dikhna chahiye, CLI exit code 1 aana chahiye.
- Pin hatao, wahi system pass. Ye test bina, "validator hai" daava aadha hai.
- CLI exit codes: 0 = pass (warnings chalengi), 1 = gate fail, 2 = usage/IO error.

### 10.4 Export snapshot + honesty tests
- Har adapter ka snapshot; honesty label test (mapping adapters par
  "mapping" shabd, Material par "not HCT" lazmi).
- DTCG output schema-shape test: structured color object, alias
  reference (copy nahi), resolver + flat files dono.
- Diff test: do versions ke beech changed tokens + ΔEOK summary.

### Checklist §10
- [x] DONE property, golden vectors, gate-fail proof, snapshot/honesty contracts
- [ ] UNKNOWN CSS Color 4 spec-text literal golden vectors transcribe pending (current gap, §11).

---

## 11. Current system audit — correct / partial / wrong

Audit date 2026-12-24 (historical snapshot — neeche ke numbers us samay
ke hain, current claim nahi). Evidence us samay: `packages/{core,solver,validator,adapters}`
(ab `lib/{core,solver,validator,adapters}`), `README.md`,
`docs/research-notes.md`, `BLUEPRINT.md`. System us samay:
8 families × 12 steps × 4 modes (light, dark, light-HC, dark-HC),
104 contracts, 416 pair results, 12 adapters, 98 tests.
**Resolution (usi din ka implementation round):** current 260 contracts /
520 pair results / 13 adapters; HC AAA gate, focus+placeholder contracts,
step11-on-own-3, advisory borders, semantic lightness ladder, text
bands, categorical default 7 — sab land ho gaye (CHANGELOG dekho).
Anchor daava bhi theek hua: anchor ±5° tak nudge hota hai, doc ab
"never moved" nahi kehta.

### 11.1 CORRECT (evidence ke saath rakho)
| Decision | Evidence |
|---|---|
| OKLCH canonical, hex sirf encoding | `lib/core` (us samay `packages/core`) zero-dependency, Ottosson/CSS matrices; rendered hex gamut-mapped |
| Per-hue gamut cusp, ek curve sab par copy nahi | solver `findCusp()` L scan karke max chroma dhoondta hai; bell cusp se normalized |
| Declared pair graph, cross-product nahi | validator `defaultContracts()` = 104 contracts, role jobs se generated |
| WCAG 2.2 gate, ratio rounding up nahi, margin ke saath repair | solver repair target +0.04; `#767676/#777777` wala sach (§4.3) sambhala gaya |
| APCA excluded, "WCAG 3 compliant" claim nahi | core/validator me APCA hai hi nahi; README status saaf |
| Numeric health score nahi, pass/warn/fail gates | validator design; unexplained weighting marketing hoti |
| Disabled = warning, fail nahi | legibility contract; WCAG inactive exemption ka sahi use |
| Pins exact, kabhi override nahi; pin tode to validator fail bole | gate-fail proof test maujood (§10.3) |
| DTCG structured color + alias + resolver + flat files | adapters `dtcg`; tool support uneven wala sach label me hai |
| Mapping adapters par honesty label, Material = "not HCT" | adapters test honesty label enforce karta hai |
| MUI hex colors.json, nativeColor nahi | Founder decision ke mutabiq; loss label ke saath |
| Dark re-authored, invert nahi | per-hue solid L cusp ki taraf, tinted surfaces, text pure white se neeche |
| Machado severity-1.0, linear RGB, tritan approximate label | `lib/core/cvd.ts` (us samay `packages/core/src/cvd.ts`) + research-notes §3 |
| Harmony/mood heuristic label | README honest limits me likha hai |

### 11.2 PARTIAL (aadha sahi, poora karna hai)
| Decision | Kya kami hai | Migration cost |
|---|---|---|
| HC modes (light-HC/dark-HC) | Solver text target 7.0 / border 4.5 rakhta hai, **par validator contracts sab modes me 4.5/3.0 hi hain** — HC asal me AAA par gate hi nahi hota. On-solid bhi fixed ~4.54 par rukta hai, HC me 7 nahi dhoondta. | **Chhota:** contract me per-mode threshold; on-solid target mode-aware. ~1 din + tests. |
| Semantic anchors | Anchor hue reserved hai, par solver seed ke paas hone par anchor ko ±5° tak nudge karta hai — jabki README/blueprint kehte hain "semantic anchors never moved". Daava aur code takrate hain (§13). | **Chhota:** ya nudge hatao, ya daava badlo. Ek line ka faisla + doc sync. |
| Collision/CVD thresholds | Collision ΔH 15° + ΔEOK 0.14, CVD 0.07 — teeno invented heuristic, koi citation nahi. Kaam kar sakte hain, par "science" bolna galat hoga. | **Chhota:** heuristic label + wajah doc me; number tab badlo jab data mile. |
| Ramp bell/ladder numbers | Bell fractions aur lightness ladders haath ke chune hue hain; adjacent step ΔEOK ≥ JND ki koi check nahi — do steps ek jaise dikh sakte hain aur test pakdega nahi. | **Medium:** adjacent-step separation property test + ladder tuning. |
| Alpha/state layers | Alpha variants, state layers (hover overlay on unknown bg), scrim, shadow tint — packs Phase 4+ me hain, abhi nahi. Radix alpha scales deta hai, hum nahi. | **Medium:** alpha token generation + composite contrast contracts. |
| Focus/link/placeholder contracts | Focus ring (primary-8) adapters me hai par validator pair graph me focus-on-surface contract nahi; placeholder text exempt nahi hai par uska contract nahi. | **Chhota:** 3–4 naye contracts (§12 numbers). |
| Parse coverage | `parseColor` sirf hex, `oklch()`, `rgb()/rgba()` samajhta hai; `hsl()`, `lab()`, `color(display-p3 …)`, named colors nahi. | **Medium:** CSS Color 4 parser poora karna + vectors. |
| Golden vectors | Matrices se computed, spec-text se literal nahi (§10.1). | **Chhota:** transcribe + tolerance test. |
| Modes ki list | Primer ke 9 themes (dimmed, colorblind, tritanopia) ke muqable hamare 4 modes. Forced-colors mode tokens nahi hain. | **Bada:** naya mode = solver plan + contracts + adapters, har jagah. |
| Data-viz / syntax / gradient packs | Blueprint me Phase 4+, abhi absent. Chart tokens Atlassian deta hai, hum nahi. | **Bada:** alag pack, core proof ke baad hi. |

### 11.3 WRONG (galat hai, theek karna padega)
| Baat | Kyun galat | Theek kya hai |
|---|---|---|
| "Semantic anchors never moved" daava | Code ±5° nudge karta hai (§11.2). Daava jhootha hai, chahe nudge achha idea ho. | Ya code badlo ya daava. Dono ek saath nahi chal sakte. |
| HC mode ko high-contrast kehna bina AAA gate ke | Naam guarantee ka ehsaas deta hai jo validator check hi nahi karta (§11.2). | Per-mode thresholds gate karo, tab naam sahi hoga. |
| Harmony offsets ko system ka hissa bolna bina heuristic label har jagah | Triadic 120° law nahi hai (§2.3); studio UI me label har jagah hai ya nahi, ye audit me verify nahi hua. | Har harmony surface par "heuristic starting point" label. **UNKNOWN:** studio ke har label ki jaanch is audit me nahi hui. |

Iske alawa koi bada scientific galat decision nahi mila: koi naive CMYK
claim nahi, koi APCA gate nahi, koi fake HCT nahi, koi health score nahi.
Ye "nahi hai" wali list hi system ki sabse mazboot baat hai.

### Checklist §11
- [x] DONE correct/partial/wrong audit evidence + migration cost ke saath
- [ ] UNKNOWN studio UI ke har harmony/heuristic label ki jaanch — is audit ka scope code/docs tha, live UI nahi.

---

## 12. Top 10 fixes + scratch specification numbers

> **Resolution status (2026-12-24 implementation round):** fix 1 (HC
> gate), 2 (anchor daava — doc theek, ±5° sach likha), 3 (focus +
> placeholder contracts), 4 (adjacent ΔEOK ≥0.02 ladder/bell), 6
> (heuristic labels) aur 7 ka alpha-token hissa (MUI alpha values +
> composite contrast) land ho gaye. Fix 5 (spec-text golden vectors),
> 9 (DTCG resolver version re-verify) aur 10 (forced-colors mode) abhi
> open hain. Neeche ki list historical priority record hai.

### 12.1 Top 10 fixes (priority order)
1. **HC gate sach karo:** validator contracts per-mode threshold
   (HC: text 7.0, large/non-text 4.5), on-solid target mode-aware.
2. **Anchor daava vs code:** ±5° nudge hatao ya daava badlo; ek chuno, doc+code sync karo.
3. **Focus + placeholder contracts** pair graph me add karo (focus 3:1 adjacent, placeholder 4.5 text).
4. **Adjacent step separation test:** har family/mode me padosi steps ΔEOK ≥ 0.02, warna warning.
5. **Spec-text golden vectors** CSS Color 4 se literal transcribe karo.
6. **Heuristic labels:** collision/CVD thresholds aur harmony offsets par "heuristic, no primary proof" doc+UI me.
7. **Alpha variants:** har step ka alpha token + composite-over-surface contrast contract.
8. **Parser poora karo:** `hsl()/hwb()/lab()/lch()/color(display-p3 …)` + named colors, vectors ke saath.
9. **DTCG resolver version** schema se re-verify karke pin karo; contradiction log band karo.
10. **Forced-colors mode** design karo (system colors mapping), phir CVD theme modes (Primer se seekh) — bada kaam, aakhir me.

### 12.2 Scratch specification numbers (agar aaj scratch se banayein)
| Cheez | Number | Wajah |
|---|---|---|
| Families | **8** core (primary, secondary, accent, neutral, success, warning, danger, info) + alag chart pack | Semantic chaar reserved; brand teen; neutral ek. Zyada family = zyada collision surface. |
| Steps | **12** per family (1–2 bg, 3–5 component, 6–8 border, 9–10 solid, 11–12 text) + alpha variant har step ka | Radix jobs proven hain; 10 (Ant) me border/text jobs ghut-te hain, 16 (Spectrum) pro-tool ke liye hai. |
| Modes | **4** core (light, dark, light-HC, dark-HC) + forced-colors baad me | HC tabhi jab AAA gate sach ho (fix #1). CVD themes Phase 2. |
| Contracts | **121 per mode** = 8 families × (text11 on 1,2,3 =3; text12 on 1–5 =5; border8 on 1,2 =2; on-solid 9,10 =2) = 96, + neutral text11/12 on baaki 7 families ke step 3 = 14, + focus primary-8 on neutral 1,2 = 2, + disabled legibility = 1, + placeholder neutral-11 on neutral-3… (text11-on-3 me gin liya, alag nahi) → **113**; chart pack aaye to +8 categorical marks on bg = **121** | Current 104 se +9 (text11-on-own-3 ×8, focus ×2, −1 dedup). 113 × 4 modes = **452 pair results**; chart ke saath 484. |
| Text threshold | AA modes 4.5:1, HC modes **7.0:1** | WCAG 1.4.3 / 1.4.6 |
| Large text / non-text | AA 3.0:1, HC **4.5:1** | WCAG 1.4.3 large / 1.4.11; HC me ek step upar |
| Solver margin | target + **0.04** | Hex quantization se pass→fail na ho (§4.3) |
| Adjacent step ΔEOK | ≥ **0.02** (1 JND), warning isse neeche | Weber/JND (§2.4) |
| CVD confusion warning | simulated ΔEOK < **0.07** (heuristic label ke saath) | ~3.5 JND; proof nahi, label zaroori |
| Collision warning | ΔH ≤ **15°** aur solid ΔEOK ≤ **0.14** (heuristic) | Brand semantic meaning se takraye to bolo |
| Property seeds | **1,000** per PR, **10,000** nightly | Current policy sahi hai, rakho |
| Target size (studio UI) | ≥ **24×24** CSS px (AA), 44×44 AAA goal | WCAG 2.5.8 / 2.5.5 |

Note: 113 wala number upar gin kar diya hai taaki koi bhi dobara gin
sake; "lagbhag 120" bolna is spec me mana hai.

### Checklist §12
- [x] DONE top 10 fixes priority order me; scratch numbers families/steps/modes/pairs/thresholds gin kar
- [ ] UNKNOWN chart pack ke 8 categorical rangon ke exact hue — CVD simulation data ke bina number nahi diya jayega.

---

## 13. Contradictions log — jahan sources/code takrate hain

| # | Takraav | Faisla / sthiti |
|---|---|---|
| C1 | DTCG Resolver `version`: `2025.10` vs `2025-10-01` vs `2025-11-01` (spec table vs prose vs tools) | Abhi `2025.10` emit; schema se re-verify pending (fix #9). UNKNOWN. |
| C2 | "Semantic anchors never moved" (README/blueprint) vs solver ±5° nudge (code) | **Band (2026-12-24):** daava theek hua — doc ab ±5° nudge sach likhta hai, code waisa hi hai. |
| C3 | HC mode naam vs validator 4.5 gate | **Band (2026-12-24):** HC contracts text 7.0 / non-text 4.5 gate karte hain; on-solid large-text 4.5 (mid-lightness solid 7:1 de hi nahi sakta). |
| C4 | Radix contrast targets "APCA-based" (Radix site) vs WCAG legal gate | Dono sach ho sakte hain apni jagah; hamara gate WCAG hi rahega, APCA advisory (§6.4). |
| C5 | Machado tritan matrices maujood hain vs authors ka tritanopia claim nahi | Matrix hai, daava nahi — output "approximate" label hoga (§7.2). |
| C6 | WCAG luminance threshold 0.03928 (purana text) vs sRGB 0.04045 | Practical farak nahi; 0.04045 use karo, note rakho (research-notes §2). |
| C7 | CSS Color 4 CR hai par browsers ship kar chuke; Color 5 WD hai par `color-mix()` ship hai | Ship hona standard hona nahi; status imaandari se likho, feature fallback ke saath use karo. |
| C8 | Material tone-difference contrast ("40 tone ≈ 3:1") vs exact WCAG ratio | Andaza hai, guarantee nahi; hamara validator exact ratio measure karega. |

## 14. UNKNOWN list — ek jagah, reason ke saath

1. Ottosson primary post exact URL — is session me direct verify nahi; secondary date use hui.
2. Tailwind/Ant/Polaris-current official docs — secondary sources tak seemit daave.
3. DTCG resolver `version` exact value — sources takrate hain (C1).
4. Harmony ka universal measured threshold — exist nahi karta; heuristic hi rahega.
5. CVD 0.07 / collision 15°+0.14 thresholds ka primary proof — invented heuristic, label lagega.
6. Machado intermediate severity matrices — primary se transcribe pending.
7. Pantone current library exact values — proprietary, claim nahi hoga.
8. WCAG 3 final contrast algorithm — draft me TBD.
9. CSS HDR token contract final roop — standard abhi pakka nahi.
10. Studio UI ke har heuristic label ki live jaanch — is audit ke scope se bahar.
11. Chart categorical 8 hues ke exact number — CVD data ke bina nahi diye jayenge.
12. CSS Color 4 spec-text literal golden vectors — transcribe pending (§10.1).

---

## 15. Sources (primary pehle)

- CSS Color 4: https://www.w3.org/TR/css-color-4/
- CSS Color 5 (Working Draft): https://drafts.csswg.org/css-color-5/
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- DTCG Format 2025.10: https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/
- DTCG Resolver 2025.10: https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/
- APCA compliance/license: https://git.apcacontrast.com/documentation/minimum_compliance.html
- sRGB proposal (1996): http://www.w3.org/Graphics/Color/sRGB.html
- Radix Colors: https://www.radix-ui.com/colors
- Material 3 color system: https://m3.material.io/styles/color/system/how-the-system-works
- Material HCT science: https://m3.material.io/blog/science-of-color-design
- Adobe Leonardo: https://github.com/adobe/leonardo/blob/main/skills/leonardo-colors/SKILL.md
- IBM Carbon color: https://www.carbondesignsystem.com/building-blocks/foundations/color/guidelines
- Atlassian color: https://atlassian.design/foundations/color
- Atlassian data-viz color: https://atlassian.design/foundations/color/data-visualization-color
- Primer color usage: https://primer.style/product/getting-started/foundations/color-usage/
- Fluent 2 color tokens: https://fluent2.microsoft.design/color-tokens
- Spectrum theme/tokens: https://opensource.adobe.com/spectrum-web-components/tools/theme
- Polaris v11 color (archive): https://github.com/shopify/polaris-react-archive/blob/HEAD/polaris.shopify.com/content/previous-releases/version-11-color.mdx
- MUI native color: https://mui.com/material-ui/customization/css-theme-variables/native-color/
- Munsell system: https://www.pantone.com/media/downloads/munsell/L10_315_Defining_Color_Munsell_en.pdf
- Color perception (Britannica): https://www.britannica.com/science/color/The-perception-of-colour
- History survey: https://arxiv.org/pdf/cs/0109116
- DaltonLens (MIT, CVD reference): https://github.com/DaltonLens/DaltonLens-Python
- Internal: `BLUEPRINT.md`, `docs/research-notes.md`, `docs/architecture.md`, `README.md`

Secondary (label ke saath use hue): OKLab summary
https://en.wikipedia.org/wiki/Oklab ; Helmholtz–Kohlrausch
https://colorsift.com/articles/helmholtz-kohlrausch-effect-saturated-ui-colors-brightness ;
P3/HDR https://screentest.pro/articles/srgb-p3-hdr-explained/

### Final checklist
- [x] DONE §1 history, §2 theory, §3 units, §4 formulas, §5 ramp compare, §6 WCAG contracts, §7 CVD/data-viz, §8 tokens, §9 print/P3/HDR/CSS5, §10 test contracts
- [x] DONE §11 audit correct/partial/wrong + migration cost, §12 top10 + scratch numbers, §13 contradictions, §14 UNKNOWN with reason
- [ ] UNKNOWN upar §14 ki 12 items — har ek ka reason wahi likha hai; guess se nahi bhare gaye.
