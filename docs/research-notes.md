# Color System Engine — Research Notes (Rhea, Research/R&D)

Date: 2026-12-24. Local only. Spec input: `../BLUEPRINT.md` (adopted corrections applied:
CSS Color 4 = Candidate Recommendation, CSS Color 5 = Working Draft, APCA excluded from
core, WCAG 2.2 = legal gate, declared-pair graph, disabled = warning not failure,
DTCG 2025.10 exact, HCT optional/outside core).
Rule: every constant below is copied from a cited source; anything not verified against a
primary source is flagged **UNVERIFIED** plainly. No invented constants.

---

## 1. CSS Color 4 math

Status: W3C Candidate Recommendation (latest CR Snapshot 5 July 2022; CR Draft updates
continue, e.g. Dec 2026 listing). Not a finished Recommendation.
Source: https://www.w3.org/TR/?tags[0]=css (checked 2026-12-24);
spec: https://www.w3.org/TR/css-color-4/ ; sample code (non-normative):
https://www.w3.org/TR/css-color-4/#color-conversion-code

### 1.1 sRGB gamma (transfer function), per channel c in [0,1]
- Decode (sRGB -> linear): `c <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4`
- Encode (linear -> sRGB): `c <= 0.0031308 ? 12.92*c : 1.055*c^(1/2.4) - 0.055`
- Display-P3 uses the **same** transfer function (DCI-P3 primaries, D65 white, sRGB curve).
- Sign-preserving form needed for out-of-gamut negatives in spec sample code
  (`sign * pow((abs+0.055)/1.055, 2.4)` pattern) — implement that, do not clamp early.
Sources: CSS Color 4 §10; corroborated https://fixcolor.bennafi.com/rgb-to-oklab-conversion-guide/

### 1.2 OKLab / OKLCH <-> linear sRGB (Ottosson matrices, as in CSS Color 4)
Forward: linear sRGB -> LMS (M1), cube root each, LMS' -> OKLab (M2).
```
M1 = [[ 0.4122214708,  0.5363325363,  0.0514459929],
      [ 0.2119034982,  0.6806995451,  0.1073969566],
      [ 0.0883024619,  0.2817188376,  0.6299787005]]
M2 = [[ 0.2104542553,  0.7936177850, -0.0040720468],
      [ 1.9779984951, -2.4285922050,  0.4505937099],
      [ 0.0259040371,  0.7827717662, -0.8086757660]]
```
Inverse: OKLab -> LMS' (M2^-1), cube each, LMS -> linear sRGB (M1^-1).
```
M2^-1 = [[1,  0.3963377774,  0.2158037573],
         [1, -0.1055613458, -0.0638541728],
         [1, -0.0894841775, -1.2914855480]]
M1^-1 = [[ 4.0767416621, -3.3077115913,  0.2309699292],
         [-1.2684380046,  2.6097574011, -0.3413193965],
         [-0.0041960863, -0.7034186147,  1.7076147010]]
```
OKLCH: `C = hypot(a,b)`, `h = atan2(b,a)` degrees normalized [0,360);
`a = C*cos(h)`, `b = C*sin(h)`. Achromatic: C=0, hue powerless/`none` in CSS.
Note: matrices updated by Ottosson 2021-01-25 (higher-precision sRGB matrix); pre-2021
copies differ in last digits — do not use stale constants.
Sources: https://fixcolor.bennafi.com/hex-to-oklch-conversion-guide/ ;
https://fixcolor.bennafi.com/oklab-to-rgb-conversion-guide/ (both reproduce CSS Color 4 /
Ottosson constants; cross-checked identical across multiple independent implementations).

### 1.3 Linear sRGB <-> CIE XYZ D65
```
lin-sRGB -> XYZ-D65 =
[[0.41239079926595934, 0.357584339383878,   0.1804807884018343 ],
 [0.21263900587151027, 0.715168678767756,   0.07219231536073371],
 [0.01933081871559182, 0.11919477979462598, 0.9505321522496607 ]]
XYZ-D65 -> lin-sRGB =
[[ 3.2409699419045213, -1.5373831775700935, -0.4986107602930033 ],
 [-0.9692436362808798,  1.8759675015077206,  0.04155505740717561],
 [ 0.0556300796969936, -0.20397695888897657, 1.0569715142428786 ]]
```
D65 white (x=0.3127, y=0.3290): XYZ = [0.3127/0.3290, 1, (1-0.3127-0.3290)/0.3290]
≈ [0.95046, 1, 1.08906]. Middle row ≈ WCAG luminance weights (0.2126/0.7152/0.0722 rounded).
Sources: https://lists.w3.org/Archives/Public/public-css-archive/2022Sep/0036.html ;
https://lists.w3.org/Archives/Public/public-css-archive/2021Feb/0116.html
(spec sample-code matrices recalculated from primaries+white; 4-decimal IEC matrices are
rounded and cause white != exactly [1,1,1] across D65 spaces — use full precision).

### 1.4 Linear Display-P3 <-> CIE XYZ D65
Primaries: R(0.680,0.320) G(0.265,0.690) B(0.150,0.060), white D65 (0.3127,0.3290).
```
lin-P3 -> XYZ-D65 =
[[0.48657094864821626, 0.26566769316909294, 0.1982172852343625 ],
 [0.22897456406974884, 0.6917385218365062,  0.079286914093745  ],
 [0,                   0.04511338185890257, 1.0439443689009757 ]]
XYZ-D65 -> lin-P3 =
[[ 2.4934969119414245, -0.9313836179191236, -0.40271078445071684],
 [-0.8294889695615749,  1.7626640603183468,  0.02362468584194359],
 [ 0.03584583024378433,-0.0761723892680417,  0.9568845240076873 ]]
```
Route P3<->sRGB and P3<->OKLCH goes via XYZ-D65 / linear sRGB (no direct matrix needed;
if precomputed, derive by multiplication and test against this route).
Source: https://lists.w3.org/Archives/Public/public-css-archive/2022Sep/0036.html

### 1.5 Bradford chromatic adaptation D65 <-> D50 (linear Bradford, ICC simplification)
```
D65 -> D50 =
[[ 1.0479298208405488,   0.022946793341019088, -0.05019222954313557 ],
 [ 0.029627815688159344, 0.990434484573249,    -0.01707382502938514 ],
 [-0.009243058152591178, 0.015055144896577895,  0.7518742899580008  ]]
D50 -> D65 =
[[ 0.9554734527042182,  -0.023098536874261423,  0.0632593086610217   ],
 [-0.028369706963208136, 1.0099954580058226,    0.021041398966943008 ],
 [ 0.012314001688319899,-0.020507696433477912,  1.3303659366080753   ]]
```
Caveat (spec issue #9607, 2023-11-17): these were computed from rounded Bradford cone
matrix [[0.8951,0.2664,-0.1614],[-0.7502,1.7135,0.0367],[0.0389,-0.0685,1.0296]].
Correction (2026-12-24 research round, report §12): the round-trip error
of the matrices above was computed at ~1.6e-7, not ~1e-4 as this note
originally claimed — the ~1e-4 figure was wrong. Decision for core: use
spec matrices verbatim for CSS compatibility; document round-trip
tolerance in tests (deltaEOK, not exact equality).
Source: https://github.com/w3c/csswg-drafts/issues/9607

### 1.6 CIE Lab / LCH (D50 in CSS)
D50 white (x=0.3457, y=0.3585): XYZ = [0.3457/0.3585, 1, (1-0.3457-0.3585)/0.3585]
≈ [0.96422, 1, 0.82521]. Constants: epsilon = 216/24389, kappa = 24389/27.
```
f(t) = t > epsilon ? cbrt(t) : (kappa*t + 16)/116
fx=f(X/Xn) fy=f(Y/Yn) fz=f(Z/Zn)   (XYZ-D50, Xn/Yn/Zn = D50 above)
L* = 116*fy - 16 ; a* = 500*(fx-fy) ; b* = 200*(fy-fz)
Inverse: fy=(L*+16)/116; fx=fy+a*/500; fz=fy-b*/200;
  xr = fx^3 > epsilon ? fx^3 : (116*fx-16)/kappa   (same form for zr)
  yr = L* > kappa*epsilon ? ((L*+16)/116)^3 : L*/kappa
  X=xr*Xn, Y=yr*Yn, Z=zr*Zn
LCH: C=hypot(a*,b*), h=atan2(b*,a*) deg; a*=C*cos(h), b*=C*sin(h).
```
Route: sRGB/P3 (D65) -> XYZ-D65 -> Bradford -> XYZ-D50 -> Lab/LCH. Never Lab on D65 XYZ.
Sources: https://colr.app/formats/cielab/ ; CSS Color 4 §9.1 (D50 Lab).

### 1.7 deltaEOK
Euclidean distance in OKLab: `sqrt((L1-L2)^2 + (a1-a2)^2 + (b1-b2)^2)`. CSS Color 4 §20.3
(delta-E OK). JND used by gamut mapping = 0.02 (see 1.8).

### 1.7a Alpha compositing (source-over)
`out = a*fg + (1-a)*bg` per channel (Porter-Duff source-over). The
formula is space-neutral: it is correct in whatever space the values
are expressed, and the result differs by space (50% black over white:
0.5 in gamma-encoded sRGB, ~0.735 encoded if composited in linear
light). Neither is "the correct one" in the abstract — browsers
composite in gamma-encoded sRGB, so the engine does the same
(`compositeOver`) and contrast is measured on the composited rendered
color. Earlier wording implying linear compositing is correct and
encoded is a legacy bug was wrong (report §12/audit).

### 1.8 Gamut mapping (CSS Color 4 algorithm, as spec'd)
Hold OKLCH L and H, binary-search C down; accept clipped color when within JND.
Exact steps (destination = sRGB or Display-P3 etc.):
1. If destination has no gamut limits (XYZ-D65/D50, Lab, LCH, Oklab, Oklch): convert, return.
2. Convert origin to OKLCH. If L >= 1 return destination white [1,1,1] (alpha kept);
   if L <= 0 return black [0,0,0]. (Formulation in spec pseudocode; verify exact
   boundary wording against current CR Draft before coding — **partially UNVERIFIED**,
   see sources.)
3. If already in gamut: convert to destination, return.
4. `JND = 0.02`, `epsilon = 0.0001`. `clip(color)` = convert to destination, clamp each
   component to its reference range [0,1]. `delta` = deltaEOK.
5. current = origin OKLCH; clipped = clip(current); E = delta(clipped, current);
   if E < JND return clipped.
6. Binary search chroma: min=0, max=origin C, min_inGamut=true; while max-min > epsilon:
   chroma=(min+max)/2; current.C=chroma;
   - if min_inGamut and inGamut(current): min=chroma; continue
   - clipped=clip(current); E=delta(clipped,current);
     if E < JND: if JND-E < epsilon return clipped; else {min_inGamut=false; min=chroma}
     else max=chroma
7. Return clipped.
Honesty note: result is NOT pure chroma reduction — the JND/clip acceptance can shift
L/H slightly (that is intentional, avoids excessive chroma loss). UI/docs must say so.
Sources: https://lists.w3.org/Archives/Public/public-css-archive/2023Dec/0624.html
(spec pseudocode revision); https://lists.w3.org/Archives/Public/public-css-archive/2022Jul/0083.html

### 1.9 Golden vectors (computed 2026-12-24 from §1.2 matrices; cross-checked vs published)
```
#FF0000 -> oklch(0.627955 0.257683 29.2339)   oklab(0.627955 0.224863 0.125846)
#00FF00 -> oklch(0.866440 0.294827 142.4953)
#0000FF -> oklch(0.452014 0.313214 264.0520)
#FFFFFF -> oklch(1 0 none) ; #000000 -> oklch(0 0 none) ; #808080 -> L 0.599871 C 0
#FF7F50 -> oklab(0.735113 0.128225 0.108538) oklch(0.735113 0.167994 40.2467)
#FF0000 -> lab(54.29% 80.8 69.89) approx (D50); color(display-p3 0.9175 0.2003 0.1386) approx
oklch(0.70 0.40 150) gamut-mapped to sRGB -> #00C248 (clip-only would give #00D600)
```
Published cross-check: red oklch(62.8% 0.25768 29.23) — https://auricartisan.com/convert/hex-oklch/
**UNVERIFIED as literal spec-text examples**: I could not fetch the full CR text in this
session to quote its example values verbatim; vectors above are computed from the spec
matrices and match published conversions. Implementer must add spec-example vectors
directly from https://www.w3.org/TR/css-color-4/ before claiming "spec golden vectors".

## 2. WCAG 2.2 contrast (core legal gate)
Status: W3C Recommendation (Oct 2023). Contrast criteria unchanged from 2.1.
- Relative luminance (sRGB): channel c = byte/255; linearize (§1.1; WCAG text threshold
  historically 0.03928 vs sRGB 0.04045 — no practical difference; use 0.04045 and note it);
  `L = 0.2126*R + 0.7152*G + 0.0722*B` (linear channels).
- Contrast ratio: `(Llighter + 0.05) / (Ldarker + 0.05)`, range 1..21. **No rounding up**:
  4.499:1 fails 4.5:1. Check: #767676 on #FFFFFF = 4.542 (pass AA normal);
  #777777 on #FFFFFF = 4.478 (fail); black/white = 21.
- Thresholds: SC 1.4.3 (AA) normal text 4.5:1, large text 3:1 (large = >=18pt, or
  >=14pt bold; ~24px / ~18.66px bold at 96dpi). SC 1.4.6 (AAA) normal 7:1, large 4.5:1.
  SC 1.4.11 (AA) non-text (UI component identification/states, essential graphics) 3:1
  against adjacent colors.
- Exemptions (exact scope): incidental text — part of an **inactive user interface
  component**, pure decoration, not visible to anyone, or part of a picture with other
  significant visual content — and logotypes have no contrast requirement (1.4.3/1.4.6).
  1.4.11 likewise does not apply to inactive components (nor to browser-default
  appearance not modified by author, nor essential presentation e.g. flags/logos).
  => Engine rule (blueprint): disabled/inactive = legibility **warning**, never a gate failure.
  Placeholder text is NOT exempt.
Sources: WCAG 2.2 https://www.w3.org/TR/WCAG22/ (URL as cited in search results;
**verbatim-quote UNVERIFIED in-session**, wording above is the well-established SC text
corroborated by multiple secondary sources, e.g.
https://www.frontendhelpers.com/wcag-colour-contrast-guide ).

## 3. CVD simulation — models, matrices, LICENSE verdict
### 3.1 Machado, Oliveira & Fernandes 2009 (recommended core model)
"A Physiologically-based Model for Simulation of Color Vision Deficiency",
IEEE TVCG 15(6), DOI 10.1109/TVCG.2009.113. 11 matrices per type, severity 0.0..1.0 step
0.1, applied to **linear RGB**, interpolate between nearest severities. Severity 1.0:
```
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
Caveats: (a) paper itself restrains tritan modeling (shift approximation, does not truly
reach tritanopia) — label tritan output approximate; consider Brettel for tritanopia.
(b) Intermediate-severity matrices (0.1..0.9) NOT reproduced here — **must be transcribed
from the paper/thesis tables, not interpolated from identity** (identity-blend is a
different, weaker approximation; label it if ever used).
Sources: http://profs.ic.uff.br/~laffernandes/content/publications/journal/2009_tvcg_15(6)/machado_oliveira_fernandes-tvcg-15(6)-2009-corrected.pdf ;
matrices cross-checked https://ponderloop.com/tools/color-blindness-simulator/

### 3.2 Brettel, Viénot & Mollon 1997 / Viénot et al. 1999
Brettel 1997 (JOSA A 14(10):2647-2655, DOI 10.1364/JOSAA.14.002647) is **not a single
3x3 matrix**: linear RGB -> LMS (Smith-Pokorny), project onto one of two confusion
half-planes per deficiency (separating plane decides), back to RGB. Handles tritanopia
properly. Viénot 1999 shows protan/deutan half-planes are near-coplanar, so one matrix
each suffices **for protan/deutan only**; single-matrix tritan is inaccurate.
Commonly circulated matrices (gamma-encoded RGB in most tools — a known misuse):
```
protanopia:    [[0.567,0.433,0],[0.558,0.442,0],[0,0.242,0.758]]
deuteranopia:  [[0.625,0.375,0],[0.700,0.300,0],[0,0.300,0.700]]
tritanopia:    [[0.950,0.050,0],[0,0.433,0.567],[0,0.475,0.525]]  <- NOT Viénot-valid; do not ship as "Viénot tritan"
```
Provenance of these rounded matrices is murky (Wickline/HCIRN via colorjack, gist notes
"very inaccurate"): https://gist.github.com/Lokno/df7c3bfdc9ad32558bb7 — **do not use as
core**. If Brettel is implemented, implement the LMS half-plane algorithm from the paper
or from DaltonLens (below), with test vectors.

### 3.3 License verdict (plain)
- Papers (Machado 2009 IEEE; Brettel 1997 OSA): copyrighted articles; **no open license
  grant found** for text/code. Facts/algorithms/matrices: implement from the published
  matrices/method in our own code with citation (Machado et al. 2009; Brettel et al. 1997).
  This is the safest route. Do not copy paper text/figures or third-party code without license.
- DaltonLens-Python: **MIT** — code may be reused/ported with MIT notice retained.
  https://github.com/DaltonLens/DaltonLens-Python (implements Viénot 1999, Brettel 1997,
  Machado 2009). If we port any of its code/constants beyond published matrices, keep attribution.
- Recommendation: core = Machado severity matrices (own implementation, citation in
  docs + code comment); optional Brettel (via paper algorithm or MIT-attributed port)
  for tritanopia. Never the Wickline rounded matrices.

## 4. DTCG 2025.10
Status: Design Tokens Community Group **Final Community Group Report**, first stable
version, published 2025-10-28. **Not a W3C Standard, not on W3C Standards Track**
(spec's own status text). Three modules: Format, Color, Resolver.
Sources: https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/ ;
http://designtokeninquiry.com/guides/w3c-design-tokens
- Token = JSON object with `$value`; name = key path. `$type` on token or inherited from
  nearest parent group; tools must not guess type from value. Names cannot start with
  `$` or contain `{`, `}`, `.`.
- Color `$value` object: `{ "colorSpace": "oklch", "components": [L, C, H],
  "alpha": 0..1 (optional, default 1), "hex": "#rrggbb" (optional 6-digit fallback,
  no alpha in hex) }`. Components: exactly 3, number or `"none"` (missing/powerless).
  14 colorSpaces: `srgb`, `srgb-linear`, `hsl`, `hwb`, `lab`, `lch`, `oklab`, `oklch`,
  `display-p3`, `a98-rgb`, `prophoto-rgb`, `rec2020`, `xyz-d65`, `xyz-d50`.
  Ranges follow CSS Color 4 (e.g. oklch L 0..1; lab L 0..100; hsl S/L 0..100).
- Alias: `"$value": "{color.blue.600}"` (curly-brace, whole-token, resolves to target
  `$value`, chains allowed, cycles = error). Also `$ref` JSON Pointer form
  (`{"$ref": "#/color/green/600/$value"}`) for part-of-value references — newer,
  tool support thinner; prefer curly-brace for aliases we emit.
- `$deprecated`: `true` | `false` | string explaining replacement; on token or group.
  Also `$description`, `$extensions` (vendor-namespaced), `$extends` (group inheritance),
  `$root` (group base token). File ext `.tokens.json` suggested.
- Resolver (`.resolver.json`): `{ "$schema": "https://www.designtokens.org/schemas/2025.10/resolver.json",
  "name": ..., "version": "2025.10", "sets": { core: { sources: [...] } },
  "modifiers": { theme: { contexts: { light: [...], dark: [...] }, default: "light" } },
  "resolutionOrder": [ {"$ref":"#/sets/core"}, {"$ref":"#/modifiers/theme"} ] }`.
  Later in resolutionOrder wins on conflict; outputs = cross-product of modifier contexts;
  modifier needs >=1 context (tools reject zero; give >=2 in practice); modifier may
  include a set, not another modifier.
  **UNVERIFIED / spec inconsistency flagged**: one secondary source reports the final
  Resolver report's property table says version `2025-10-01` while prose says
  `2025-11-01`, and tools (Terrazzo) accept only `"2025.10"`. Emit `"2025.10"`,
  re-check against the Resolver module + schema before release.
  Sources: https://terrazzo.app/docs/guides/resolvers/ ; https://anhtu.dev/design-tokens-teaching-ai-agents-to-build-on-brand-ui-3235
- Stable vs draft: 2025.10 = stable/intended for implementation; earlier editors' drafts
  (2021/2022/2025-07) differ materially (color was hex string). Tool support for
  Resolver + color objects is still uneven — emit flat single-mode files too.

## 5. APCA, CSS Color 5, and adapter naming (mapping-only honesty)
### 5.1 APCA — excluded from core (blueprint decision, verified)
APCA (Andrew Somers / Myndex) is a public-beta candidate method; **not part of WCAG 2.2**;
WCAG 3 is a Working Draft and its contrast algorithm is "yet to be determined" (placeholder
in draft). Never claim "WCAG 3 compliant". License: royalty-free only for predicting
contrast for **web content** on self-illuminated displays; prohibited without written
license: medical, clinical, human-safety, aerospace, transportation, automotive, military
and other non-web uses; no alteration of essential algorithm/constants; must stay current
(base algorithm 0.0.98G-4g / apca-w3 0.1.9 beta); APCA/SAPC trademarks, compliance-level
naming rules, revocation for non-compliance. => separate optional advisory package only,
with license note; no gate/health result may depend on it.
Sources: https://raw.githubusercontent.com/Myndex/SAPC-APCA/master/LICENSE.md ;
https://git.apcacontrast.com/documentation/minimum_compliance.html ;
https://coolcolor.space/guides/apca-vs-wcag

### 5.2 CSS Color 5 — Working Draft
W3C Working Draft (latest Dec 2026 listings; FPWD 2020-03-03), may change/be obsoleted;
inappropriate to cite as other than work in progress. Features (relative color syntax,
color-mix, light-dark, device-cmyk/@color-profile at-risk) = progressive enhancement only.
Sources: https://www.w3.org/standards/history/css-color-5 ; https://www.w3.org/TR/?filter-tr-name=css

### 5.3 MUI palette shape (adapter target; hex colors.json per Altaf decision)
`palette.mode: 'light'|'dark'`; intentions `primary|secondary|error|warning|info|success`
each `{main, light, dark, contrastText}` (light/dark/contrastText auto-derived by MUI if
omitted — we emit all four explicitly); `grey: {50,100,...,900, A100,A200,A400,A700}`;
`text: {primary, secondary, disabled}`; `background: {default, paper}`;
`divider`; `action: {active, hover, hoverOpacity, selected, selectedOpacity, disabled,
disabledBackground, disabledOpacity, focus, focusOpacity, activatedOpacity}`;
`common: {black, white}`; `contrastThreshold`, `tonalOffset`.
Sources: https://mui.com/material-ui/integrations/tailwindcss/tailwindcss-v4/ (grey/action
CSS vars); palette shape corroborated in MUI docs mirrors. **Note**: exact current MUI
major version shape must be re-verified against mui.com palette docs at adapter build time.

### 5.4 Tailwind CSS v4 @theme
CSS-first: `@theme { --color-brand-500: oklch(...); }` — `--color-*` namespace generates
bg-/text-/border-/ring-/fill-/stroke- utilities and emits CSS variables. `@theme inline`
when value references another var; `@theme static` to always emit; `--color-*: initial`
clears default palette. Top-level only (no nesting/media). Dark mode via variant/custom
variant or var remapping under `.dark` + `@theme inline`.
Source (secondary, verify vs tailwindcss.com/docs/theme at build): https://newstack.dev/cheatsheets/tailwind/

### 5.5 Figma variables import
Official documented import = **DTCG JSON** into Figma Design (collections/modes created
from tokens; nested groups -> slash names; `$extensions` with `com.figma` prefix;
cross-collection alias via `com.figma.aliasData`). Supported color spaces on import are
limited (help center lists HSL/sRGB) — wide-gamut OKLCH/P3 will be flattened/lost; emit
sRGB hex/components for Figma target and report loss. No proprietary "Figma variables
JSON" import format is officially documented; plugin formats (each plugin's own) are not
a standard — do not target them as "Figma format".
Source: https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables/?ref=figarc.com

### 5.6 Apple color sets (.colorset/Contents.json)
Folder `<Name>.colorset/Contents.json`: `{ "colors": [ { "idiom": "universal",
"color": { "color-space": "srgb"|"display-p3", "components": {"red":"1.000",
"green":"0.000","blue":"0.000","alpha":"1.000"} } }, { "idiom":"universal",
"appearances":[{"appearance":"luminosity","value":"dark"}], "color": {...} },
... high contrast: {"appearance":"contrast","value":"high"}; dark+HC = both entries ],
"info": {"author":"xcode","version":1} }`. No appearances = Any Appearance (light/default).
Components are strings 0..1 as Xcode writes them. **UNVERIFIED against Apple primary docs
in-session**: Apple's archived asset-catalog JSON reference predates Dark Mode and does
not document `appearances`; format above is Xcode-written/compiler-verified per secondary
source. Validate by compiling a generated catalog in Xcode before claiming support.
Source: https://obelisk.club/blog/xcode-asset-catalog-image-sets.md
Mapping honesty: semantic mapping only — never hardcode Apple system color values.

### 5.7 Android Compose
`Color(0xFFRRGGBB)` — 32-bit ARGB, alpha first (`FF`=opaque; omitting alpha = transparent).
Also `Color(red=, green=, blue=, alpha=, colorSpace=ColorSpaces.Srgb|DisplayP3)` floats.
sRGB hex adapter is lossy for P3 colors; use float+DisplayP3 form when P3 target chosen.
Sources: https://developer.android.com/develop/ui/compose/designsystems/material?authuser=2 ;
https://cs.android.com/androidx/platform/frameworks/support/+/androidx-main:compose/ui/ui-graphics/src/commonMain/kotlin/androidx/compose/ui/graphics/Color.kt

### 5.8 Fluent 2 alias naming (examples, mapping-only)
Global ramp -> alias -> component; components consume aliases. Examples:
`colorNeutralForeground1/2/3/4`, `colorNeutralForegroundDisabled`,
`colorNeutralForegroundOnBrand`, `colorNeutralBackground1..6` (+Hover/Pressed/Selected),
`colorNeutralStroke1`, `colorBrandBackground` (+Hover/Pressed/Selected),
`colorBrandBackground2`, `colorBrandForeground1/2`, `colorBrandForegroundLink`,
`colorBrandStroke1`, `colorCompoundBrandForeground1`, `colorStatusSuccessForeground1`,
`colorStatusDangerForeground1`, `colorSubtleBackground`. CSS vars: `--colorNeutralForeground1` etc.
Source: https://fluent2.microsoft.design/color-tokens2/

### 5.9 Primer functional naming (examples, mapping-only)
Base scales 0-13 per hue -> functional tokens. Current CSS vars:
`--fgColor-default|muted|accent|success|attention|danger|open|closed|done`,
`--bgColor-default|muted|inset|emphasis|accent-muted|accent-emphasis|success-muted|danger-muted`,
`--borderColor-default|muted|accent-muted|accent-emphasis`,
plus control/button families (`--button-primary-bgColor-rest` etc.).
Older docs use `fg.default`, `bg.default`, `border.default` dotted form — emit current
`fgColor-*` form, note alias. Themes: light, dark, dimmed, high-contrast, colorblind, tritanopia.
Sources: https://github.com/primer/primitives/blob/HEAD/contributor-docs/design/color-scales.md ;
https://primer-fcc11b14a4-26441320.drafts.github.io/foundations/color/

### 5.10 Atlassian grammar (mapping-only)
`color.<property>.<role>.<emphasis>.<state>` — property: background|text|icon|border
(+link/skeleton/blanket); role: neutral|brand|information|success|warning|danger|
discovery|accent.<gray|red|green|blue|yellow|orange|teal|purple|magenta|lime>|inverse|input|selected;
emphasis: subtlest|subtler|subtle|(default)|bold|bolder|boldest;
state: hovered|pressed|selected|focused|disabled. Examples: `color.text`,
`color.text.subtle`, `color.background.brand.bold`, `color.background.danger.bold.hovered`,
`color.text.accent.blue`, `color.border.focused`. CSS vars `--ds-text`, `--ds-background-danger-bold-hovered`.
Choose by meaning, not look. Source: https://atlassian.design/foundations/color

### 5.11 Material 3 role names (paired on- roles; mapping-only unless HCT module used)
primary, on-primary, primary-container, on-primary-container,
secondary, on-secondary, secondary-container, on-secondary-container,
tertiary, on-tertiary, tertiary-container, on-tertiary-container,
error, on-error, error-container, on-error-container,
primary-fixed, primary-fixed-dim, on-primary-fixed, on-primary-fixed-variant,
secondary-fixed, secondary-fixed-dim, on-secondary-fixed, on-secondary-fixed-variant,
tertiary-fixed, tertiary-fixed-dim, on-tertiary-fixed, on-tertiary-fixed-variant,
surface-dim, surface, surface-bright, surface-container-lowest, surface-container-low,
surface-container, surface-container-high, surface-container-highest,
on-surface, on-surface-variant, surface-variant, outline, outline-variant,
inverse-surface, inverse-on-surface, inverse-primary, scrim, shadow, surface-tint,
background, on-background. CSS tokens `--md-sys-color-<role>`.
Rule: every fill role pairs with its `on-` role; contrast guarantee applies to the pair.
Our OKLCH solver mapping onto these names is **not** Material HCT generation — label
"Material 3 role-name mapping", never "Material You dynamic color", unless the optional
Apache-2.0 Material Color Utilities/HCT module is actually used.
Source: https://material-web.io/theme/color/ (role list; verify vs m3.material.io at build)

## 6. mulberry32 PRNG
Algorithm (Tommy Ettinger, 2017; JS form by bryc): 32-bit state, period 2^32.
```js
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; // [0,1)
  };
}
```
License: original C dedicated to public domain under CC0 1.0
(https://creativecommons.org/publicdomain/zero/1.0/); bryc JS collection labelled
"License: Public domain". Safe to implement with attribution note. Not cryptographic;
known output-coverage weakness (cannot produce ~1/3 of 32-bit values) — fine for seeded
palette randomize/property tests, never for secrets/tokens.
Sources: https://github.com/bryc/code/blob/master/jshash/PRNGs.md ;
https://gist.githubusercontent.com/psicomante/d414a67e4a543b916a0673676d8a4038/raw/8fe823ef157841986a99f272a3840fa3fae26f81/mulberry32.c

## 7. Unverified / must re-check before coding claims
1. CSS Color 4 spec-text example golden vectors verbatim (computed vectors given instead).
2. Gamut-mapping L>=1 / L<=0 boundary exact wording in current CR Draft.
3. WCAG SC verbatim quotes (substance corroborated; fetch w3.org/TR/WCAG22 to quote).
4. DTCG Resolver `version` value inconsistency (emit "2025.10"; check schema/errata).
5. Machado intermediate severity matrices 0.1-0.9 (transcribe from paper/thesis).
6. Apple .colorset appearances format vs Apple primary docs (validate in Xcode).
7. MUI/Tailwind/Material current-version shapes vs official docs at adapter build time.
8. Figma DTCG import supported color spaces (help center list may change).
