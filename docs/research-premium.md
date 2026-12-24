# Research — premium round: color science, history, and big-company systems

What this document is: the evidence base behind the premium round, with
official sources. Every claim is labelled:

- **MUST** — normative standard or physical/biological fact. The engine
  conforms to these; breaking one is a bug.
- **NOTE-ONLY** — draft, advisory method, heuristic, or vendor
  convention. Useful context, sometimes adopted as a labelled heuristic,
  never presented as a standard or a guarantee.

Status checked 2026-12-24 against the official pages linked below.

## 1. Standards status (the honest table)

| Topic | Status | Label | Official source |
|---|---|---|---|
| CSS Color 4 (OKLCH/OKLab, Lab/LCH, `color()`, gamut mapping, deltaEOK) | W3C Candidate Recommendation; implemented in all major browsers | MUST for syntax/math we emit | https://www.w3.org/TR/css-color-4/ |
| CSS Color 5 (`color-mix()`, relative color syntax, `light-dark()`, `contrast-color()`) | W3C Working Draft — still a draft, features shipping unevenly | NOTE-ONLY: draft only, never a conformance claim | https://drafts.csswg.org/css-color-5/ |
| WCAG 2.2 contrast (4.5:1 text, 3:1 large/non-text, 7:1 AAA text, 4.5:1 AAA large) | W3C Recommendation; the legal/audit gate in most jurisdictions | MUST | https://www.w3.org/TR/WCAG22/ and https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html |
| APCA (perceptual lightness contrast, Lc) | Independent public-beta project; **not** in WCAG 2.x, and the WCAG 3 draft has not adopted a contrast algorithm | NOTE-ONLY: advisory second opinion only, never the gate | https://apcacontrast.com/ |
| WCAG 3 | Working Draft, explicitly a work in progress | NOTE-ONLY | https://www.w3.org/TR/wcag-3.0/ |
| DTCG design tokens 2025.10 (Format/Color/Resolver) | Final Community Group Report, "considered stable", **not a W3C Standard and not on the W3C Standards Track** | NOTE-ONLY as a standard; adopted as an interchange format with that label | https://www.designtokens.org/tr/2025.10/ |
| CIE colorimetry (XYZ, Lab, LCH, D50/D65, ΔE) | CIE publications; the measurement foundation under CSS Color 4 | MUST for conversions | https://cie.co.at/ |
| ICC profiles | Industry standard for device color management | MUST context for Display-P3/sRGB interchange | https://www.color.org/ |
| `forced-colors` / system colors (Canvas, CanvasText, ButtonFace…) | CSS Color Adjustment / Media Queries; implemented for Windows High Contrast | MUST to respect, never override with `forced-color-adjust: none` on text | https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors |
| `prefers-color-scheme`, `prefers-contrast` | Media Queries Level 5, widely implemented | MUST to honor as the initial mode | https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme |
| Machado et al. CVD simulation (2009) | Peer-reviewed model, severity 1.0 matrices published; tritan endpoint is an approximation the authors themselves restrain | MUST label tritan approximate; NOTE-ONLY as "what a person sees" | https://doi.org/10.1109/TVCG.2009.113 |

Engine stance that follows from the table: WCAG 2.2 ratios gate;
APCA may be shown as advisory only (and is kept out of `lib/core/`);
CSS Color 5 features are never required by exported CSS; DTCG output
is labelled a community format, not a W3C standard.

## 2. Physics — what color is

- **Spectrum, not paint.** Visible light is electromagnetic radiation
  roughly 380–750 nm. A surface's color is its spectral reflectance
  multiplied by the illuminant spectrum and integrated against the
  eye's sensitivities — which is why the same token looks different
  under D65 daylight vs a warm lamp, and why two different spectra can
  match (**metamerism**). MUST.
- **Additive vs subtractive.** Screens add light (RGB primaries);
  pigments/inks subtract (CMY(K) absorption). A palette solved for
  screens does not transfer to print by copying hex values. MUST.
- **Gamut is geometry.** sRGB and Display-P3 are triangles (in
  chromaticity) around D65 white; OKLCH chroma maxima vary by hue and
  lightness (the cusp: yellow peaks light, blue peaks dark). Any
  "same chroma for every hue" ramp is physically wrong. MUST — this
  is why the solver scans each hue's cusp.
- **Structural color.** Interference/diffraction (thin films, Morpho
  butterfly scales, opal) produces color without pigment; relevant as
  a reminder that hue is not a substance. NOTE-ONLY for UI tokens.
- **Scattering.** Rayleigh scattering (sky blue), Mie scattering
  (clouds white) — the physics behind why "atmospheric" palettes feel
  the way they do. NOTE-ONLY.
- **Blackbody/Planckian locus.** Correlated color temperature of
  neutrals (warm/cool) traces the Planckian locus; our neutral
  temperature is a tint direction, not a measured CCT. NOTE-ONLY
  label, MUST not claim Kelvin values we did not compute.

## 3. Chemistry — where pigments came from

- **Egyptian blue** (calcium copper silicate, ~2500 BCE) is the first
  synthetic pigment; **ultramarine** from lapis lazuli was worth more
  than gold in Renaissance Europe until synthetic ultramarine (1828).
  Color scarcity shaped art history. NOTE-ONLY context.
- **Tyrian purple** (murex snails), **cochineal** red, **madder**,
  **indigo** — dye chemistry tied color to trade and empire.
  NOTE-ONLY.
- **Perkin's mauveine (1856)** opened synthetic aniline dyes; the
  modern pigment industry (and later, display phosphors/OLED emitters)
  is applied chemistry. NOTE-ONLY.
- **Fugitive pigments** fade (lightfastness ratings); the digital
  analogue is token drift — a palette without a diff/verification
  step fades silently. This is why `diffSystems` and rebuild-verified
  fixes exist. Heuristic analogy, NOTE-ONLY.
- **Fluorescence/whitening agents** shift paper white blue-ward; the
  "white" a palette sits on is a material choice. NOTE-ONLY.

## 4. Biology and perception

- **Trichromacy.** Three cone classes (L/M/S) with overlapping
  sensitivities; Young–Helmholtz theory, confirmed by 20th-century
  microspectrophotometry. Three primaries suffice for a match, never
  for spectral identity. MUST.
- **Opponent processing.** Hering's red–green / blue–yellow channels
  are reflected in OKLab's a/b axes and in why red/green categorical
  pairs collapse under deuteranopia. MUST context for CVD checks.
- **Color-vision deficiency.** Protan/deutan (red/green) affect
  roughly 8% of men and 0.5% of women of Northern European descent;
  tritan (blue/yellow) is rare. Never encode meaning by hue alone —
  pair with icon, label, shape, or position. MUST (also WCAG 1.4.1
  Use of Color: https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).
- **Lightness perception is nonlinear and context-dependent**
  (simultaneous contrast, Hunt effect, Helmholtz–Kohlrausch effect:
  saturated colors look brighter). OKLCH L is a good engineering
  approximation, not a perception guarantee. MUST label honestly.
- **Achromatic colors have no hue.** A grey seed's "hue 0" is a
  parsing artifact (red), not a brand. The solver treats near-zero
  chroma seeds as tinted neutrals. MUST.

## 5. Mathematics — the geometry we compute in

- **Grassmann's laws / trichromatic matching** → CIE 1931 XYZ: a
  linear, device-independent space where mixing is vector addition.
  MUST foundation. https://cie.co.at/
- **MacAdam ellipses (1942)** showed XYZ distance is not perceptual
  distance → CIE Lab/LCH (1976) and ΔE formulas (CIEDE2000) as
  corrections. MUST context; we use deltaEOK (Euclidean in OKLab)
  per CSS Color 4, JND ≈ 0.02.
- **OKLab/OKLCH (Ottosson, 2020)** — fitted for perceptual uniformity
  with simple matrices; adopted by CSS Color 4. Our canonical model.
  https://bottosson.github.io/posts/oklab/
- **Munsell / Ostwald / NCS** — historical perceptual atlases; their
  hue/value/chroma intuition survives in every ramp tool. NOTE-ONLY.
- **Harmony geometry** (complementary, triadic, tetradic…) is circle
  arithmetic, not perception science. Adopted as labelled heuristics
  with collision checks against reserved semantic hues. NOTE-ONLY.
- **Golden-angle / maximin selection** for categorical palettes:
  spread candidates by 137.508° and greedily maximize the minimum
  pairwise deltaEOK, including under CVD simulation. The separation
  number is reported; below threshold is stated, not hidden.
  Method: ours; threshold 0.07 is a heuristic (~3.5 JND). NOTE-ONLY.
- **Contrast ratio** is a luminance formula with known weaknesses
  (polarity-blind, thin-font-blind). It is still the normative gate;
  APCA models polarity/size but remains advisory (section 1). MUST
  gate on WCAG, NOTE-ONLY for APCA.

## 6. History in one pass

Newton's prism experiments (1666, *Opticks* 1704) → Young trichromacy
(1802) → Maxwell color photography/matching (1855–61) → Helmholtz
physiological optics → Munsell atlas (1905) → CIE 1931 XYZ → MacAdam
ellipses (1942) → CIE Lab (1976) → sRGB (1996, HP/Microsoft) →
WCAG contrast ratios (2008/2018/2023) → Display-P3 in consumer
hardware (2015+) → OKLab (2020) → CSS Color 4 wide-gamut CSS →
DTCG token format stabilization (2025.10). Each step replaced
"looks right on my screen" with a measurement; this engine follows
the same direction. NOTE-ONLY narrative, dates are public record.

## 7. Big-company systems — what they do, what we take

| System | Their model | Official source | Our stance |
|---|---|---|---|
| Material 3 (Google) | HCT color space, tonal palettes, dynamic color from a seed | https://m3.material.io/styles/color/system/overview | Role-name mapping adapter only; we do not claim HCT generation |
| Radix Colors | 12-step scales with fixed step jobs (bg → solid → text) | https://www.radix-ui.com/colors | Step-job structure adopted; values solved per seed, not copied |
| Apple HIG | Semantic system colors, light/dark/increased-contrast appearances, Display-P3 | https://developer.apple.com/design/human-interface-guidelines/color | Colorset mapping with appearances; system colors never hardcoded |
| Fluent 2 (Microsoft) | Alias tokens over global palette, theme variants | https://fluent2.microsoft.design/color | Alias-name mapping adapter |
| Atlassian Design | Token grammar `color.property.role.emphasis.state` | https://atlassian.design/foundations/color | Grammar mapping adapter |
| Primer (GitHub) | Functional fg/bg/border tokens, multiple themes incl. colorblind themes | https://primer.style/foundations/color | Functional-name mapping; CVD checking is our own gate |
| Carbon (IBM) | Categorical/sequential/diverging data-viz palettes, colorblind-safe sets | https://carbondesignsystem.com/data-visualization/color-palettes/ | Method reference for the categorical generator + CVD separation report |
| ColorBrewer (Brewer) | Cartographic schemes, colorblind-safe flags | https://colorbrewer2.org/ | NOTE-ONLY reference; print/map assumptions differ from UI |
| Okabe–Ito palette | 8-color colorblind-safe categorical set | https://jfly.uni-koeln.de/color/ | NOTE-ONLY benchmark; we generate per-seed and measure instead of copying |
| Tailwind CSS | Utility palette, v4 `@theme` CSS variables | https://tailwindcss.com/docs/colors | Native v4 `@theme` export; every mode remaps bare vars too |
| MUI (Material UI) | Palette intentions (primary/error/…), hex `colors.json` in this project | https://mui.com/material-ui/customization/color/ | Hex palette export, no `nativeColor` claim |
| Adobe Leonardo | Contrast-ratio-driven palette generation | https://leonardocolor.io/ | Closest philosophy (solve to ratio); we solve a declared pair graph, not single pairs |
| Shopify Polaris / Salesforce Lightning | Semantic token systems at platform scale | https://polaris.shopify.com/ · https://www.lightningdesignsystem.com/ | NOTE-ONLY: proof semantic aliases + forced-colors matter at scale |

## 8. What the premium round changed because of this research

1. Config is validated strictly (unknown keys, NaN, bogus enums are
   errors) — a measurement tool must not silently coerce input.
2. Achromatic seeds produce tinted-neutral brand families (section 4).
3. Seed lightness/chroma anchor the solid measurably (section 2 cusp
   geometry still bounds it).
4. Alpha is composited in contrast and preserved in pins — never
   silently dropped (section 5: ratio needs a real background).
5. `parseColor` is strict and covers hsl/lab/lch/`color(display-p3)`
   with CSS clamping (CSS Color 4, MUST).
6. High-contrast modes use AAA-grade thresholds (text 7, non-text 4.5;
   on-solid labels gated as large text at 4.5 even in HC, because a
   mid-lightness solid cannot reach 7:1 against any label — "AAA-grade"
   must not be read as 7:1 everywhere) and the `large-text` kind is
   actually declared (WCAG 2.2). Current contract graph: 260 contracts,
   520 pair results (see docs/packages.md).
7. Fix patches are verified by rebuild; unverified patches are
   withdrawn instead of suggested (section 3 token-drift lesson).
8. CLI gates are real: no write on failure without `--force`,
   `--fail-on-warn`, empty/duplicate adapter handling.
9. Diff sees on-solid, authored-OKLCH, added and removed tokens.
10. Studio share URL carries the config in the hash; initial mode
    follows `prefers-color-scheme`/`prefers-contrast`; no fake
    "docs opened" feedback; one gamut-label vocabulary.
11. Categorical data-viz palette with CVD separation check and
    adapter export; forced-colors system-color block; semantic
    success/warning/danger/info aliases in CSS.
