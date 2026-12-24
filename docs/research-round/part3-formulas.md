# Part 3 — Formulas + Numeric Verification (Color System Engine)

> **Status:** Research only, 2026-12-24. कोई code change नहीं, कोई deploy/push नहीं।
> **भाषा:** आसान हिंदी (देवनागरी) + English technical terms / formulas / code।
> **तरीका:** हर formula के साथ (1) copy-ready formula, (2) मेरे द्वारा compute किया
> गया numeric example — steps के साथ, (3) "हमारे engine में कहाँ गलती हो सकती है"।
> सारे numeric examples इस session में Python से independently compute किए गए हैं,
> और engine (`packages/core/src`, tsx से import करके) का actual output §16 में है।
> जहाँ engine में formula है ही नहीं, वहाँ साफ लिखा है **NOT IMPLEMENTED**।

## 0. मौजूदा docs का audit (formula हिस्से)

- `docs/color-science-spec.md` §4 (lines 194–282): gamma, OKLab forward matrix,
  contrast, ΔEOK, alpha, naive CMYK, gamut mapping का सार है। **कमी:** XYZ matrices,
  Bradford, Lab/LCh, OKLab inverse, HSL/HSV/HWB, APCA formula, ΔE76/94/CMC/2000,
  color-mix, CVD matrices — ये formula रूप में वहाँ नहीं हैं (§4 checklist खुद
  ΔE00 को UNKNOWN कहता है)। Alpha §4.5 कहता है "linear light में सही" — पर engine
  gamma space में composite करता है और browser भी CSS colors को gamma-encoded
  sRGB में composite करता है; यह contradiction §13/§17 में दर्ज है।
- `docs/research-notes.md` §1–§3: CSS Color 4 matrices, Bradford, Lab, gamut
  pseudocode, WCAG, Machado severity-1.0 matrices — constants सही निकले (नीचे
  engine से match)। **कमी/गलती:** (a) §1.5 Bradford round-trip "~1e-4 inexact"
  कहता है — मेरा computed product दिखाता है error ~1e-7 है (§3 नीचे), यानी
  notes का दावा बढ़ा-चढ़ा है। (b) §1.9 golden vectors "spec-text से literal
  नहीं" — यह सच अब भी है; §16 में engine output उन computed vectors से match
  करता है, पर spec-text transcription अब भी pending है। (c) Machado intermediate
  severity matrices notes में नहीं थीं — इस file के Appendix A में हैं।
- Engine code audit का पूरा नतीजा §17 (deviations, file+line के साथ)। सबसे बड़ी
  खोज पहले ही बता देते हैं: **`maxChroma()` का binary search blue hue के पास
  गलत जवाब देता है** क्योंकि OKLCH में fixed L,h पर chroma ray gamut से बाहर
  जाकर फिर अंदर आती है (non-monotonic)। Pure blue (L 0.452014, C 0.313214,
  h 264.052) gamut में है, पर `maxChroma(0.452014, 264.052)` = **0.265592**
  लौटाता है। Solver का `findCusp()` इसी पर बना है, इसलिए blue cusp भी गलत
  आता है (L 0.49, C 0.287658; असली cusp blue के पास L≈0.452, C≈0.313 है)।
  Detail §11 में।

**Primary sources (हर section में inline भी):** CSS Color 4
https://www.w3.org/TR/css-color-4/ (Candidate Recommendation, finished
Recommendation नहीं), sample code
https://www.w3.org/TR/css-color-4/#color-conversion-code , WCAG 2.2
https://www.w3.org/TR/WCAG22/ , CSS Color 5 (Working Draft)
https://www.w3.org/TR/css-color-5/ , Ottosson OKLab
https://bottosson.github.io/posts/oklab/ , Machado et al. 2009
DOI 10.1109/TVCG.2009.113, Brettel–Viénot–Mollon 1997 DOI
10.1364/JOSAA.14.002647, Sharma–Wu–Dalal 2005
https://hajim.rochester.edu/ece/sites/gsharma/papers/CIEDE2000CRNAFeb05.pdf

---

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

## 18. Checklist

- [x] DONE sRGB gamma encode/decode + sign-preserving + numeric (§1)
- [x] DONE linear sRGB ↔ XYZ-D65 matrices + numeric (§2)
- [x] DONE Bradford D65↔D50 + round-trip जाँच (§3)
- [x] DONE Lab/LCh D50 + inverse + numeric (§4)
- [x] DONE OKLab/OKLCH matrices दोनों दिशा + numeric (§5)
- [x] DONE HSL/HSV/HWB दोनों दिशा + numeric; engine में क्या नहीं है (§6)
- [x] DONE relative luminance + WCAG ratio + thresholds (§7)
- [x] DONE APCA Lc formula + thresholds + license/status ईमानदारी (§8)
- [x] DONE ΔE76/CIE94/CMC/CIEDE2000/ΔEOK + Sharma pair से verify + कब valid (§9)
- [x] DONE CSS Color 4 gamut mapping step-by-step + numeric (§10)
- [x] DONE max-chroma binary search + cusp + blue non-monotonic proof (§11)
- [x] DONE chroma-reduction vs lightness-shift vs clip numeric तुलना (§12)
- [x] DONE alpha compositing gamma vs linear numeric (§13)
- [x] DONE color-mix normalization + premultiplied numeric (§14)
- [x] DONE CVD Brettel/Viénot/Machado + severity + anomalous + achromatopsia (§15, Appendix A)
- [x] DONE golden table + engine actual output (§16)
- [x] DONE deviations file+line (§17), contradictions + UNKNOWN (§19)
- [ ] UNKNOWN नीचे §19 की list — guess से नहीं भरी गई

## 19. Contradictions + UNKNOWN

**Contradictions (sources/code आपस में टकराते हैं):**
1. Bradford round-trip: research-notes §1.5 "~1e-4 inexact" vs मेरा computed
   product error ~1.6e-7। Matrix pair लगभग exact inverse है; असली छोटा फर्क
   white-point rounding से आता है (Lab white a,b ≈ 5e-6)। Notes का number ठीक होना चाहिए।
2. Alpha compositing: spec §4.5 "linear light में सही" vs engine gamma
   composite vs browser gamma composite। Rendered सच gamma है; physics सच
   linear है — दोनों को नाम देकर अलग रखना होगा।
3. color-mix sum = 0: पुराना CSS Color 5 draft "invalid" कहता था, नया draft
   (multi-color syntax) alpha 0 + 50/50 mix देता है। कौन-सा version target
   है, यह तय किए बिना implement मत करो।
4. APCA thresholds: APCA guidance (Lc 75 body आदि) vs WCAG 2.2 legal gate —
   `#767676`/white WCAG AA pass (4.5422) पर APCA Lc 71.57 body-minimum से
   नीचे। दोनों अपने-अपने system में सच हैं; gate सिर्फ WCAG रहेगा।
5. Machado tritan matrices मौजूद हैं vs authors का tritanopia claim नहीं —
   matrix है, दावा नहीं; output approximate label के साथ ही जाएगा।
6. CIE94 reference chroma: C1 (reference) vs geometric mean √(C1·C2)
   symmetric रूप — implementations अलग-अलग हैं; कौन-सा, लिखना ज़रूरी है।
7. Achromatopsia gray: WCAG-luminance gray vs OKLab-L gray — एक ही नाम,
   अलग जवाब (red `#7F7F7F` vs `#888888`)।
8. WCAG luminance threshold 0.03928 (पुराना text) vs sRGB 0.04045 — practical
   फर्क नहीं (कोई byte बीच में नहीं), engine 0.04045 पर है, comment दर्ज है।

**UNKNOWN (पक्का जवाब नहीं मिला, reason के साथ):**
1. CSS Color 4 spec-text के literal example golden values — इस session में
   spec का example text verbatim transcribe नहीं हुआ; §16 के expected values
   matrices से compute किए गए हैं। "Spec golden vectors" claim से पहले
   https://www.w3.org/TR/css-color-4/ से literal transcription चाहिए।
2. Blue क्षेत्र के बाहर और कहाँ-कहाँ OKLCH chroma ray non-monotonic है —
   सिर्फ blue hue पर proof है; पूरे hue circle का scan इस round में नहीं हुआ।
   maxChroma fix से पहले वह scan चाहिए।
3. Machado intermediate matrices का primary-source transcription — Appendix A
   के matrices colorspace/colorspacious परंपरा से लिए गए हैं (secondary),
   severity-1.0 row engine/notes से match करती है, पर हर intermediate row
   paper की table से एक-एक करके verify नहीं हुई।
4. Brettel के exact LMS matrices/anchors के primary numeric values — method
   और anchors paper से verify हैं, पर implementation-ready constants
   (Smith–Pokorny matrix रूप, separating plane) इस round में transcribe नहीं हुए;
   DaltonLens (MIT) से लेना हो तो attribution के साथ।
5. APCA का भविष्य का version/license बदलाव — 0.0.98G-4g current माना गया है;
   WCAG 3 में final algorithm UNKNOWN है, इसलिए कोई compliance claim नहीं।
6. CVD threshold 0.07 और categorical separation का primary proof — heuristic
   है, law नहीं (पहले से दर्ज सच, यहाँ भी बना रहता है)।
7. CSS Color 5 color-mix का final रूप — Working Draft है, multi-color syntax
   बदल रहा है; implement करते समय उस दिन का draft फिर check करना होगा।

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
