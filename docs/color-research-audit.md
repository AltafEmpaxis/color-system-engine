# Color Research Audit — पहले क्या था, अब क्या हुआ

> 2026-12-24, complete research round के साथ। Founder सवाल: "तुमने क्या
> color system के बारे में अभी तक research किया है, देखना ये सारी चीज़ें
> and best approach and best research है।" जवाब: पहले research था, पर
> अधूरा और कुछ जगह ग़लत/stale था। इस round ने gaps भरे, गलतियाँ
> पकड़ीं, और code को measure करके challenge किया।
> Final report: `docs/color-research-final-report.md` (4,004 lines)।
> Part files: `docs/research-round/part1..part7-*.md`।

## 1. पहले क्या था (inventory)

| File | Lines | क्या था | हालत |
|---|---|---|---|
| `BLUEPRINT.md` | 188 | Global adoption blueprint, architecture, phases | दिशा सही; 0 URLs — दावे uncited |
| `docs/research-notes.md` | 434 | CSS Color 4 math, WCAG, CVD license, DTCG, APCA | Constants ज़्यादातर सही; Bradford round-trip दावा ग़लत |
| `docs/research-premium.md` | 183 | Standards status, physics/chemistry/biology, big-company systems | "HC AAA-grade" आधा-सच (on-solid HC में भी 4.5) |
| `docs/color-science-spec.md` | 765 | Hindi+English spec, sections 0–15, history→units→formulas→ramp→contrast→CVD→tokens→print→tests→audit→top10 | सबसे बड़ा पुराना doc; कई जगह stale (नीचे) |
| `docs/architecture.md` | 158 | Monorepo, package APIs, pair graph | 208 contracts/416 pairs सही; 0 URLs |
| `docs/design-round/research.md` | 284 | Studio look & feel benchmark | Design round के लिए सही, color science नहीं |

कुल पुराना research: ~2,012 lines (design-round समेत)।

## 2. Gaps — brief के मुक़ाबले क्या ग़ायब था

1. **History:** Goethe, Ostwald, Maxwell, CIE 1960/1964, CMC, CIE94,
   ICC, HSLuv/HPLuv, CIECAM02, CAM16, Display P3, Rec.2020, HDR, HCT
   — ग़ायब या एक line।
2. **Theory:** ज़्यादातर effects (Bezold-Brücke, Abney, Hunt, Stevens,
   Helmholtz-Kohlrausch, chromatic adaptation, harmony evidence…)
   ग़ायब; जो थे उनके sources secondary।
3. **Units:** encyclopedia अधूरी — video Y-family, print systems
   (NCS/RAL/HKS/DIC/Toyo/ANPA/Focoltone/Trumatch), color-mix सारे
   spaces, contrast-color, HDR PQ/HLG ग़ायब।
4. **Formulas:** XYZ/Bradford/Lab/HSL/APCA/ΔE family/color-mix/CVD
   matrices के copy-ready formula + computed examples ग़ायब।
5. **Ramp/contrast:** systems compare था, पर अपने engine के measured
   numbers नहीं थे — dark text ~11:1, ladder ΔEOK, warning olive की
   असली वजह कोई नहीं जानता था।
6. **CVD/data-viz:** rules थे, measurement नहीं — semantic collapse
   (ΔEOK 0.010) और categorical default-fail पता ही नहीं था।
7. **Tokens:** DTCG/resolver schema, MUI official alpha values,
   Tailwind dark variant — गहराई ग़ायब।
8. **Engine/structure:** performance numbers नहीं थे; monorepo सवाल
   कभी evidence से जाँचा ही नहीं गया था।

## 3. पुरानी research क्या ग़लत कहती थी (इस round में पकड़ा)

1. Spec §11 stale: "104 contracts, 12 adapters, 98 tests, parser सिर्फ़
   hex/oklch/rgb" — सच: 208 contracts, 13 adapters, 118 tests, parser
   hsl/lab/lch/oklab/color() भी समझता है।
2. Spec top fix "HC gate नहीं होता" — अब done है; doc open दिखाता है।
3. "Semantic anchors never moved" — code ±5° nudge करता है; दावा झूठा।
4. Bradford round-trip "~1e-4 error" — computed ~1.6e-7, दावा ग़लत।
5. Spec §4.5 alpha: "linear सही, encoded पुराना व्यवहार" — Porter-Duff
   space-neutral है; engine gamma composite करता है (browser से match),
   doc ठीक होना चाहिए।
6. Young-Helmholtz में L/M/S cone नाम समय से पहले; Newton circle
   बराबर hue angle नहीं था; sRGB साल का क्रम भ्रामक; CIEDE2000 के तीन
   साल एक में मिले।
7. DTCG text CSS Color 4 को "Working Draft" कहता है — असल में
   Candidate Recommendation (Draft) है।
8. README stale: 98 tests/7 files/~35 s बनाम सच 118/8/106 s।
9. Brief description vs code 3 फ़र्क़: borders advisory नहीं gate हैं;
   focus contract है ही नहीं; text11 own-bg3 contract नहीं।

## 4. इस round ने क्या जोड़ा / ठीक किया

- 6 phase employees + QA auditor, कुल part files 4,646 lines;
  final report 4,004 lines, 14 sections brief के exact क्रम में।
- History timeline पूरी (हर row: साल/व्यक्ति/बदलाव/समस्या/टूटा/बदला),
  theory 20 effects, units 84 rows, formulas हर एक computed example
  सहित (Sharma CIEDE2000 pair 2.0425 match), ramp measured numbers
  6 seeds × modes, CVD/token deviations D1–D30 file+line सहित,
  print/P3/HDR adopt-wait-never, engine performance measured
  (build+validate 66–84 ms, tests 118/118, 106 s)।
- Engine के असली bugs research से मिले (code change इस round में
  नहीं): `maxChroma` blue non-monotonic bug, `findCusp` हमेशा sRGB
  (P3 mode में भी), achromatic hue=0, parser clamp, categorical
  default-fail चुप export।
- Structure verdict evidence से: single package `lib/`+`src/`
  (CEO lean 2-part दिशा सही, research एक कदम और simple); monorepo
  backend नहीं होता — plain लिखा है।
- QA: completeness PARTIAL-PASS, 10 citations sample (8/10 पूरी सही,
  0 fabricated), 6 numeric recompute 6/6, 24 contradictions merged
  फैसले सहित, UNKNOWN ~45→25 असली, saturation statement।

## 5. अब भी क्या बाकी है (ईमानदारी से)

1. Phase 2 theory numbers ~5/20 में पूरे — बाकी definition/model।
2. ~~Part 5 (CVD/tokens) Roman Hindi में है — Devanagari रूपांतरण बाकी।~~ बंद (2026-12-24 implementation round, fix #10): Sections 8/9 पूरे Devanagari में convert हुए, technical terms/numbers/citations preserved।
3. Primary pages अब भी नहीं खुले: Apple/Microsoft generation math,
   Tailwind/Ant/Polaris official, Figma OKLCH storage, APCA license
   exact text।
4. Recommended curve/bell/threshold numbers heuristic हैं —
   1,000-seed run + visual test बिना पक्के नहीं।
5. ~~BLUEPRINT/architecture में 0 URLs — दावे uncited।~~ बंद (fix #10): BLUEPRINT superseded-in-part note + sources section के साथ, architecture final report/research-notes को cite करता है।
6. Library नाम/npm availability UNKNOWN।

**निष्कर्ष:** पहले की research दिशा में सही थी, गहराई और measurement
में नहीं। अब research saturated है — अगला round research का नहीं,
top-10 fixes को fix+verify करने का होना चाहिए।

## 6. Implementation round postscript (2026-12-24, fix #10)

Top-10 fixes land हुए (CHANGELOG "Implementation round" देखो):
maxChroma analytic, powerless hue null, contracts 260/520
(focus/placeholder/own-3/advisory), text bands, semantic lightness
ladder, categorical default 7 + passes surfaced, canonical tokens,
Tailwind custom-variant, MUI alpha, slider ~54→18.5 ms. Docs sync:
README/architecture/packages/spec current counts पर, test total
hardcode हटा, anchor/Bradford/alpha दावे ठीक, BLUEPRINT
superseded-in-part, Part 5 Devanagari पूरा। बाकी ईमानदारी से:
sequential/diverging not provided, spec-text golden vectors, DTCG
resolver version re-verify, forced-colors mode, Phase 2 theory
numbers, library नाम availability UNKNOWN।
