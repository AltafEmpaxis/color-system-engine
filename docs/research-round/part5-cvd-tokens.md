# Part 5 — CVD + Data-Viz + Tokens/Exports (Phase 7 + Phase 8)

> Research employee report. Sirf research — koi code change, deploy ya push nahi.
> Engine/adapters read-only chalaye gaye (seed `#2563eb` default case + 5 aur seed,
> categorical n=2..12 × 6 seed-hue × light/dark). Har JSON example neeche
> `JSON.parse` se validate kiya gaya hai — result §5.10 aur checklist me hai.
> Bhasha: simple Hindi (Devanagari) + English technical terms/token names.

## 0. Seedha sach — pehle ye padho

1. **Hamara CVD simulation sahi direction me hai, par aadha hai.** Machado 2009
   severity-1.0 matrices, linear RGB par — ye sahi hai (`packages/core/src/cvd.ts`).
   Par severity dial (0.1–0.9) nahi hai, Brettel cross-check nahi hai,
   achromatopsia nahi hai, aur tritan approximate label code comment me hai,
   user-facing diagnostics me sirf validator detail string me aata hai.
2. **Semantic solids CVD me sach me collapse hote hain — number ke saath.**
   Light mode me `warning` solid vs `danger` solid ka deutan-simulated
   ΔEOK = **0.010** (threshold 0.07 se 7 guna neeche). `success` vs `info`
   ka tritan-simulated ΔEOK = **0.026**. Wajah root me hai: saare solids
   ek hi lightness (L≈0.61–0.62 light, 0.72 dark) par baithe hain, to hue
   confusion ke baad lightness separation bacha hi nahi. Validator sirf
   warning deta hai, solver fix nahi karta — ye design decision hai, par
   iska matlab hai "CVD-safe semantic" ka daava hum nahi kar sakte.
3. **Default seed par hi categorical 8 fail hai.** Seed `#2563eb` light
   categorical min CVD ΔEOK = **0.0603 < 0.07, passes=false**, phir bhi
   CSS/dataviz/solver bina kisi visible warning ke 8 chart colors export
   kar dete hain (dataviz.json me number hai, CSS me kuch nahi). 6 seeds me
   se 2 light ya dark me fail hue. n=8 par 12 seed/mode combos me 9 pass,
   n=10 aur n=12 par **0/12 pass** — phir bhi API 12 tak allow karti hai.
4. **Sequential / diverging / heatmap palette engine me hai hi nahi.**
   Sirf categorical hai. Spec §7.4 rules likhta hai, code unhe implement
   nahi karta. Dataviz adapter = sirf categorical, sirf light/dark
   (HC modes light/dark palette reuse karte hain).
5. **Token layers aadhi hain.** Primitive (8 families × 12 steps) mazboot hai.
   Semantic layer patli hai (DTCG me sirf 16 alias, CSS me alag set —
   dono ek dusre se match nahi karte: CSS `--color-surface` = neutral-1,
   DTCG `surface` = neutral-2). Component layer hai hi nahi.
6. **MUI export shape sahi, values me teen galtiyaan hain:** `light` token
   step-8 (border role, desaturated) se aata hai — warning light
   `#a68958` ek grey-brown hai, tonal variant nahi; `action`/`text`/
   `divider` solid hex hain jabki MUI official alpha values use karta hai
   aur opacity fields (`hoverOpacity` aadi) gayab hain; light mode me
   `background.paper` (neutral-2) `default` (neutral-1) se gehra hai —
   elevation ulta.
7. **DTCG export spec ke sabse kareeb hai** — structured color object,
   alias reference, resolver + flat files. Resolver `version: "2025.10"`
   ab confirm hai (Terrazzo + schema dono yahi kehte hain; spec ke andar
   ki inconsistency purani baat hai, §8 contradictions dekho).
8. **Tailwind export kaam karega par `dark:` variant tootega.** Hum
   `[data-theme="dark"]` par `--color-*` remap karte hain (utilities chalengi),
   par `@custom-variant dark` nahi dete, to user ka `dark:` class
   `prefers-color-scheme` follow karega, hamare data-theme ko nahi —
   dono alag-alag chalenge, ye bug report pakki hai.

---

## 1. Existing audit — spec + code, deviation file+line ke saath

### 1.1 Kya padha

- `docs/color-science-spec.md` §7 (CVD/data-viz, line 379–430), §8
  (tokens, line 434–505), §11 fix list, §12 numbers, §13 contradictions.
- `docs/research-notes.md` §3 (CVD models/license), §4 (DTCG), §5.3–5.11
  (MUI/Tailwind/Figma/Apple/Compose/Fluent/Primer/Atlassian/Material).
- `packages/core/src/cvd.ts` (87 lines), `packages/core/src/categorical.ts`
  (175 lines), `packages/validator/src/index.ts` CVD diagnostics
  (line 304–345), `packages/solver/src/index.ts` categorical wiring
  (line 788–801, 859).
- `packages/adapters/src/core-adapters.ts` (css/tailwind/dataviz/mui/dtcg/json),
  `mapping-adapters.ts` (material/fluent/primer/atlassian/apple/compose/figma),
  `shared.ts`, `diff.ts`, `types.ts`, `index.ts`.
- Engine read-only run: 6 seeds par `buildSystem`, saare 13 adapters export,
  har `.json` file `JSON.parse` — **sab parse OK** (list §5.10).

### 1.2 Spec sahi hai jahan

| Baat | Spec | Code | Verdict |
|---|---|---|---|
| Machado severity-1.0, linear RGB | §7.2 | `cvd.ts:36-51` matrices, `rgbToLinearSrgb` pehle | ✅ sahi |
| Tritan approximate label | §7.2 | `cvd.ts:11-13` comment, validator detail me | ⚠️ aadha (UI label UNKNOWN) |
| Wickline matrices kabhi nahi | §7.2 | code me nahi hain | ✅ |
| CVD threshold 0.07 heuristic label | §7.3 | `validator:103`, `categorical.ts:27` default | ✅ label doc me hai |
| DTCG color object + alias + resolver + flat | §8.1 | `core-adapters.ts:190-268` | ✅ shape sahi |
| MUI hex colors.json, nativeColor nahi | §8.2 | `core-adapters.ts:170-188` | ✅ founder decision follow |
| Mapping adapters = mapping only label | §8.5 | har adapter `honesty` string | ✅ |
| Figma = DTCG path, variables-shaped label | §8.5 | `mapping-adapters.ts:219-248` | ✅ |

### 1.3 Deviations — file + line

**CVD / categorical:**

| # | Deviation | Jagah | Asar |
|---|---|---|---|
| D1 | Spec §7.2 "core = Machado severity matrices" (plural, dial) bolta hai; code sirf severity 1.0 hai, intermediate transcribe pending khud spec checklist me hai | `cvd.ts:8-9`, spec line 430 | Anomalous trichromacy (sabse aam case, §2.1) simulate hi nahi hota |
| D2 | Spec §7.4 categorical max 5–7; API count 2..12 allow karti hai, solver hamesha 8 banata hai | `categorical.ts:96-98`, `solver:797-798` | n=10/12 par separation kabhi pass nahi (measured 0/12), phir bhi export hota hai |
| D3 | Spec §7.4 "lightness takreeban barabar"; code 3 lightness bands (0.48/0.58/0.68 light) use karta hai — ye spec se alag par asal me behtar strategy hai (§2.4), spec update hona chahiye | `categorical.ts:63` | Doc aur code ka jhagda; jeet code ki honi chahiye, wajah likh kar |
| D4 | Categorical background contrast check hi nahi: light L=0.68 wale marks (`#d5812e` 2.91:1, `#33a3e0` 2.74:1 on `#f9fcff`) WCAG 1.4.11 ke 3:1 se neeche hain | `categorical.ts` pura — bg parameter sirf mode hai | Chart marks background par fail, koi diagnostic nahi |
| D5 | `passes=false` par bhi bina warning export: CSS chart vars me separation ka koi nishan nahi | `core-adapters.ts:31-34`, `shared.ts:72-82` | User ko lagta hai palette checked-safe hai |
| D6 | Light/dark categorical hue identity alag: chart-4 light hue 315° (purple), dark hue 206° (cyan) — category ka rang mode badalte hi badal jata hai | measured, seed `#2563eb` | Cross-mode chart pehchan tootti hai |
| D7 | Chart-1 brand hue hai par brand solid nahi: `#4174dd` (L0.58 C0.17) vs primary-9 `#2762e2`; chart-8 phir wahi hue 262.88° dohrata hai | `categorical.ts:122-129`, measured | "Brand leads series" aadha sach; ek hue do baar |
| D8 | Validator CVD sirf semantic solids (step 9) check karta hai; text steps (11), border (8), chart series, brand-vs-semantic CVD — kuch nahi | `validator:304-345` | Asli confusion aksar text/icon par hota hai |
| D9 | Simulation input OKLCH out-of-sRGB ho to linear RGB negative → matrix → per-channel clamp; clamp ΔE ko distort karta hai, koi note nahi | `cvd.ts:76-82` | Wide-gamut colors ka CVD number bharosemand nahi |
| D10 | Achromatopsia simulation nahi hai | `cvd.ts:23-29` type list | Grayscale check (sabse sasta CVD proxy) gayab |

**Tokens / exports:**

| # | Deviation | Jagah | Asar |
|---|---|---|---|
| D11 | Semantic set har adapter me alag: CSS `surface`=neutral-1 (`shared.ts:88`), DTCG `surface`=neutral-2 (`core-adapters.ts:226`), MUI `paper`=neutral-2, Material `surface`=neutral-1 | upar wali lines | Ek hi system, chaar "surface" — token graph ek nahi hai |
| D12 | CSS semantic values hex hain, primitives OKLCH — semantic layer me wide-gamut loss chup-chaap | `shared.ts:85-96` `semantic()` hex return karta hai | `--color-brand` sRGB hex, `--color-primary-9` OKLCH — ek hi rang, do sach |
| D13 | DTCG semantic sirf 16 alias; `surface-hover` hai par `surface-subtle/active/strong`, `border-subtle`, `brand-text/border`, semantic hover/subtle/text/border/on-*, chart tokens — sab gayab jo CSS me hain | `core-adapters.ts:224-232` vs `shared.ts:85-96` + `core-adapters.ts:22-30` | DTCG consumer ko CSS se kam system milta hai |
| D14 | Component layer kahin nahi (button/input/card tokens) | saare adapters | Teen-layer daava (§8 spec implied) pura nahi |
| D15 | MUI `light`/`dark` step-8/10 luminance-sort se; step-8 border role hai, chroma kam — warning light `#a68958` grey-brown | `core-adapters.ts:141-147` | MUI `light` tonal variant nahi lagta, hover/filled-tonal ajeeb dikhega |
| D16 | MUI `action`/`text`/`divider` solid hex; opacity fields gayab; official MUI alpha hai (§4.6) | `core-adapters.ts:159-168` | Hover/selected unknown bg par composite nahi hoga; MUI ke apne opacity-based states se mismatch |
| D17 | MUI light `paper` default se gehra; `contrastThreshold: 4.5` (MUI default 3) bina note; `tonalOffset` diya hai par light/dark explicit hone se bekaar | `core-adapters.ts:162,169-170` | Elevation ulta; user main badle to MUI regeneration hamare values se alag hoga |
| D18 | Tailwind: `@custom-variant dark` gayab; `dark:` variant OS follow karega, tokens data-theme | `core-adapters.ts:96-106` | Aadha dark mode — sabse zyada bug-report wala deviation |
| D19 | Forced-colors block sirf CSS adapter me; Tailwind/dataviz me nahi; chart-1=chart-7=`CanvasText`, chart-3=chart-8=`GrayText` (duplicate = indistinguishable); `--color-text-muted: GrayText` (muted ≠ disabled); primitives/semantic-state tokens mapping se bahar | `core-adapters.ts:44-80` | Forced-colors me chart series aur kai states gayab/ek jaise |
| D20 | Material `surfaceDim`=neutral-2: dark mode me neutral-2 neutral-1 se halka hai, matlab "dim" bright se halka — direction ulta; `surfaceBright`=`surface`=neutral-1 duplicate | `mapping-adapters.ts:25-27` | M3 elevation order dark me tootta hai |
| D21 | Fluent `colorBrandBackgroundPressed`=`Hover`=primary-10 duplicate; `colorNeutralBackground5`=`6`; status sirf success/danger foreground, warning/info gayab | `mapping-adapters.ts:59-73` | Pressed state dikhega hi nahi |
| D22 | Atlassian mapping me chart tokens hi nahi, jabki Atlassian ki sabse khaas cheez `color.chart.categorical.1..8` hai; pressed states adhure | `mapping-adapters.ts:113-137` | Grammar ka best hissa gayab |
| D23 | Primer: `fgColor-onEmphasis`, focus, control families gayab; `bgColor-emphasis`=neutral-12 (dark me halka — theek) par on-emphasis pair nahi | `mapping-adapters.ts:88-107` | Emphasis bg par text token nahi |
| D24 | Apple sirf 11 sets, on-colors nahi, alpha hamesha `1.000`; Compose sirf primitives, semantic/Material colorScheme nahi, alpha hamesha `FF` | `mapping-adapters.ts:140-212` | Native consumer ko aadha system |
| D25 | Figma variables sirf primitives (8×12), semantic alias/chart nahi; `valuesByMode` me extra `hex` field jo Figma ka format nahi (honesty label hai, theek) | `mapping-adapters.ts:219-248` | Designer ko alias layer nahi milti |
| D26 | Plain JSON: koi `version`/`$schema` field nahi; config+meta samet 119 KB (seed `#2563eb`); meta.categorical andar hai par schema documented nahi | `core-adapters.ts:270-274`, measured | Consumer version-check nahi kar sakta; breaking change chup-chaap |
| D27 | `diffSystems` sirf primitive steps + on-solid dekhta hai; semantic/chart/alias change invisible | `diff.ts:47-118` | Versioning report aadha (§4.8) |
| D28 | DTCG `hex` field: alpha pin wala step ho to hex 8-digit ho sakta hai — DTCG hex sirf 6-digit allowed hai; achromatic hue `components` me number hai, `"none"` nahi | `core-adapters.ts:200-214` | Edge case me spec-invalid file |
| D29 | Dataviz adapter HC modes nahi deta; CSS adapter HC me light/dark categorical reuse karta hai bina note | `core-adapters.ts:108-134`, `shared.ts:73-74` | HC user ko wahi chart rang jo normal ko |
| D30 | Spec §8.3 Tailwind "UNKNOWN-primary, official docs verify pending" — is round me official docs verify ho gaye (§4.5), spec update banta hai | spec line 493-496 | Purana UNKNOWN |

### 1.4 Research-notes ki galtiyaan / purani baatein

- §3.1 matrices sahi hain, code se match karte hain. "Interpolate between
  nearest severities" sahi salah hai — identity-blend se alag, ye note
  sahi pakda gaya tha.
- §4 resolver version inconsistency: ab sulajh gaya hai — `2025.10` hi
  ekmatra valid value hai (Terrazzo docs + schema URL dono). Notes ka
  "UNVERIFIED" ab band ho sakta hai (§8 C1).
- §5.3 MUI: action shape me opacity fields listed hain notes me, par code
  unhe emit nahi karta — notes code se aage hain (D16).
- §5.4 Tailwind: `@theme static` aur `--color-*: initial` notes me hai,
  code dono use nahi karta; dark strategy notes me "`@theme inline`" hai,
  code remap strategy use karta hai — dono valid hain, par code ko
  `@custom-variant` jodna padega (D18).
- §5.8 Fluent source URL `color-tokens2/` purana hai; current page
  https://fluent2.microsoft.design/color-tokens hai.
- §5.10 Atlassian grammar sahi hai par chart tokens ka zikr notes me bhi
  nahi — wahi gap code me aaya (D22).

---

## 2. Phase 7 — CVD science

### 2.1 Prevalence — kitne log, kaunsi type (sourced numbers)

Congenital CVD ke classic numbers (Northern European ancestry par sabse
zyada data hai; ancestry ke hisaab se rate badalta hai — ye caveat har
jagah lagega):

| Type | Males | Females | Note |
|---|---|---|---|
| Overall congenital | ~8% | ~0.5% | 1 in 12 men, 1 in 200 women |
| Deuteranomaly (M shifted) | ~5% | ~0.35–0.4% | Sabse aam ek type — aadhe se zyada cases |
| Protanomaly (L shifted) | ~1% | ~0.01–0.03% | |
| Protanopia (L absent) | ~1% | ~0.01–0.02% | Red gehra bhi lagta hai |
| Deuteranopia (M absent) | ~1.2–1.5% | ~0.01% | |
| Tritanopia (S absent) | ~0.008% | ~0.008% | Autosomal — dono sexes barabar; aksar acquired (bimari/umar) bhi hota hai |
| Achromatopsia | ~0.003% order | same | Bahut rare; sirf lightness |

Sources: Webvision/NCBI prevalence table
https://www.ncbi.nlm.nih.gov/books/NBK11538/table/ch28kallcolor.T1/ ;
Machado paper abstract "~200 million people worldwide"
http://profs.ic.uff.br/~laffernandes/content/publications/journal/2009_tvcg_15(6)/machado_oliveira_fernandes-tvcg-15(6)-2009-corrected.pdf

**Engine ke liye matlab, point-wise:**

- **Anomalous trichromacy dichromacy se ~2.5 guna aam hai** (males me
  ~6.3% vs ~2.4%). Hum sirf severity 1.0 (dichromacy) simulate karte
  hain — matlab sabse aam user (deuteranomaly, mild-medium) hamare test
  me hai hi nahi. Severity 1.0 worst-case hai, isliye gate ke liye theek
  hai, par "user ko aisa dikhega" preview ke liye galat hai — preview
  severity ~0.6 par zyada sach hoga. Dono chahiye: gate 1.0, preview 0.6.
- Deutan >> protan >> tritan prevalence me. Gate teeno par rakho, par
  fix ki priority deutan pehle. Hamara worst pair warning–danger deutan
  me hi hai (0.010) — sahi jagah dard hai.
- Tritan congenital itna rare hai ki tritan gate ko deutan ke barabar
  weight dena categorical palette ko bina wajah bandhta hai (Tol Bright
  hamare tritan test me 0.033 par "fail" hai, §3.5 — palette kharab nahi,
  hamara tritan model approximate hai aur weight zyada hai). Salah:
  tritan = warning-only, gate protan+deutan par.
- Acquired CVD (diabetes, glaucoma, umar, dawaai) prevalence table me
  nahi hai — asal user base me CVD isse zyada hoga. UNKNOWN exact number.

### 2.2 Simulation models — accuracy aur seema

| Model | Tareeka | Kahan sahi | Kahan galat / seema |
|---|---|---|---|
| Brettel–Viénot–Mollon 1997 | LMS space me 2 half-planes par projection; anchors 475/575 nm (protan/deutan), 485/660 nm (tritan) | Dichromacy ka reference model; tritan bhi sahi structure me | Severity dial nahi; tritan anchor ek acquired case ke data par — patla data; output sRGB gamut se bahar ja sakta hai (clamp distortion) |
| Viénot–Brettel–Mollon 1999 | Ek plane = ek matrix (protan/deutan half-planes lagbhag co-planar hain) | Protan/deutan dichromacy, fast, gamut ke andar rehta hai | **Tritan ke liye single matrix galat hai** — half-planes door hain. Wickline rounded matrices isi ki bigdi hui copy hain, gamma RGB par chalaye jaate hain — core me kabhi nahi |
| Machado–Oliveira–Fernandes 2009 | Cone sensitivity shift; severity 0.0–1.0 step 0.1, 11 matrices/type, **linear RGB** | Ekmatra model jo anomalous + dichromacy ek saath deta hai; authors ne CVD users ke saath validate kiya | Tritan: authors khud kehte hain shift model tritanopia tak sach me nahi pahunchta — approximate label lazmi. Matrices average observer ke hain, vyakti-vyaktI farak rehta hai |

Sources: Machado paper upar wala URL; DaltonLens (MIT, teeno models ka
reference implementation) https://github.com/DaltonLens/DaltonLens-Python ;
research-notes §3.

**Accuracy ka sach:** Teeno models "average dichromat ko ye rang kaisa
lagega" ka estimate hain, diagnosis nahi, aur kisi ek vyakti ki perception
ka guarantee nahi. Design decision ke liye sahi sawal "model exact hai?"
nahi, "do rang confusion line par ek dusre ke kitne kareeb girte hain?"
hai — wahi ΔEOK simulated distance measure karta hai. Isliye:

- Gate ke liye ek model kaafi hai (Machado 1.0), par **release se pehle
  Brettel se cross-check** hona chahiye: agar Machado pass bole aur
  Brettel fail, to number bharosemand nahi. Abhi cross-check hai hi nahi.
- Gamma-encoded RGB par matrix lagana sabse aam galti hai — hum linear
  par lagate hain, ye sahi hai aur test se lock hona chahiye (white
  white rahe, grey grey rahe — matrix rows ka sum 1 hai, ye property test
  banta hai).
- Clamp: simulated color gamut se bahar jaye to per-channel clamp hue
  badal deta hai. ΔE gate ke liye clamp ke baad ka ΔE hi "screen par
  dikhne wala" hai, isliye clamp galat nahi — par report me ye likhna
  chahiye ki number clamped rendering ka hai.

### 2.3 Semantic separation — ΔE floor kitna ho, aur hamara haal

**Floor ka sach:** Koi primary source "semantic solids ke beech simulated
ΔEOK ≥ X" nahi kehta. Ye hamara heuristic hai aur aise hi label hoga.
Par number chunne ki wajah di ja sakti hai:

- ΔEOK 0.02 ≈ 1 JND (just noticeable difference) order ka hai — paas-paas
  rakhe swatches me farak dikhna shuru hota hai.
- Chart/semantic pehchan "paas rakha swatch" nahi hai — alag jagah, chhota
  mark, ek nazar me pehchan. Iske liye 3–4 JND chahiye, isliye **0.07
  (≈3.5 JND) ek defensible heuristic hai** — na law hai, na andaza bina
  wajah ka. Benchmark: Okabe-Ito 8-color palette ka min CVD ΔEOK hamare
  hi model se **0.076** aaya — matlab duniya ki sabse mashhoor CVD-safe
  palette bhi 0.07 ke just upar hai. Floor 0.10 rakhte to Okabe-Ito bhi
  fail hota. **0.07 sahi jagah hai; isse upar mat badhao, neeche mat girao.**
- Do-tier floor behtar hoga: **fail < 0.04** (≈2 JND, sach me confusable),
  **warn 0.04–0.07**, **pass ≥ 0.07**. Abhi ek hi threshold hai, isliye
  0.065 aur 0.010 ek hi "warning" me girte hain — jabki ek chalega, dusra
  bilkul nahi.

**Hamara measured haal (6 seeds, light+dark, step-9 solids):**

| Pair | Mode | Authored ΔEOK | Protan | Deutan | Tritan | Verdict |
|---|---|---|---|---|---|---|
| warning–danger | light | 0.177 | 0.098 | **0.010** | 0.154 | ❌ deutan me ek hi rang |
| success–info | light | 0.157 | 0.149 | 0.144 | **0.026** | ❌ tritan me confusable |
| success–info | dark | 0.183 | 0.174 | 0.168 | **0.028** | ❌ tritan |
| Baaki pairs (success–warning, success–danger, warning–info, danger–info) | dono | — | sab ≥0.07 (worst list me nahi aaye) | | | ✅ |

Wajah saaf hai: warning (hue 80°) aur danger (hue 27°) deutan confusion
line par ek hi jagah girte hain, aur dono ka L ek hai (0.62), to bacha
kuch nahi. Success (150°) aur info (217°) tritan me wahi haal.

### 2.4 Lightness separation strategy — asal fix yahi hai

Hue confusion CVD me kho jata hai, **lightness nahi khota** (protan me red
gehra hota hai, ye bhi ek signal hai). Isliye semantic solids ko hue ke
saath-saath lightness me bhi alag rakho:

- **Rule (proposed):** Semantic solids ke L me kam se kam **ΔL 0.08–0.10**
  ka farak un pairs ke beech jo CVD me confuse hote hain. ΔL 0.10 akela
  ΔEOK 0.10 deta hai — floor se upar, hue kuch bhi kare.
- **Kaun upar, kaun neeche — convention:** Warning halka (yellow family
  swabhavik roop se halki hai), danger gehra, success beech, info
  success se gehra ya halka — ek fixed ladder: masalan light mode me
  warning L≈0.72, success L≈0.62, danger L≈0.55, info L≈0.52 (numbers
  solver ko contrast contracts ke saath solve karne hain, ye sirf
  direction hai). Dark mode me ladder ulta nahi, wahi order rakho taaki
  pehchan mode ke paar bane.
- **Keemat:** Step-9 ka "sab families ek L" wala Radix-style symmetry
  tootega; on-solid text contrast har solid par alag solve hoga (warning
  halka → on-warning gehra text, jo abhi bhi hai). Ye keemat sahi hai —
  symmetry se zyada pehchan zaroori hai.
- **Icon/label phir bhi lazmi hai.** WCAG 1.4.1: rang akela matlab nahi
  le ja sakta. Lightness separation rang ko madadgar banata hai, akela
  signal nahi. Validator ka fix text ye sahi kehta hai — par sirf warning
  dena aur solver me kuch na karna aadha kaam hai; ladder solver me aaye
  to warning aksar gayab hi ho jayegi.
- Yahi strategy categorical me pehle se hai (3 L bands) — isliye
  categorical semantic se behtar perform karta hai. Spec §7.4 ka
  "lightness takreeban barabar" categorical ke liye purani salah hai
  (ColorBrewer qualitative ke liye kehta hai, jahan maksad "koi category
  chillaye nahi" hai); CVD-safety ke liye halka L farak (bands) behtar
  hai, bas ek band dusre se itna door na ho ki ranking lage. Bands
  0.48/0.58/0.68 (ΔL 0.10) sahi order ke hain.

---

## 3. Phase 7 — Data-viz palette generation rules (numbers ke saath)

Pehle data ki type, phir palette — galat type ki palette sabse badi galti
hai. ColorBrewer ka teen-type wala frame aaj bhi reference hai:
sequential (ordered low→high, lightness steps), diverging (meaningful
midpoint, dono taraf dark contrasting hues, beech halka), qualitative
(nominal categories, hue farak, halka lightness farak)
https://colorbrewer2.org/learnmore/schemes_full.html

### 3.1 Categorical (qualitative)

| Rule | Number | Wajah / source |
|---|---|---|
| Ek chart me rang | **5–6 aaram se, 7 max bina label ke, 8 label ke saath** | Atlassian 5–6 kehta hai, categorical tokens 1..8 deta hai https://atlassian.design/foundations/color/data-visualization-color ; ColorBrewer qualitative colorblind-safe sirf ≤4 classes tak zyadaatar schemes me https://blogs.sas.com/content/iml/2023/02/01/colorblind-safe-palettes-sas.html |
| Min pairwise simulated ΔEOK | **≥0.07 pass, 0.04–0.07 warn, <0.04 fail** | §2.3; Okabe-Ito benchmark 0.076 |
| Lightness bands | 2–3 bands, ΔL ≈0.10, kul range ≤0.22 | CVD me lightness bachta hai; zyada range = ranking ka jhootha signal |
| Chroma | C ≈0.10–0.17 (OKLCH), sab par takreeban barabar | Ek rang chillaye nahi; zyada chroma gamut clamp khata hai |
| Background contrast | Har mark **≥3:1** background se (WCAG 1.4.11); text 4.5:1 | https://www.w3.org/WAI/planning/arrm/visual-designer/ |
| Sequence | Fixed order, har chart me wahi; prefix-stable (n=4 palette n=8 ke pehle 4 hi hon) | Pehchan banti hai; hamara greedy maximin prefix-stable hai ✅ measured |
| Mode identity | Light/dark me hue order wahi, sirf L band shift | Abhi tootta hai (D6) |
| Zyada categories | Group karo, "Other" banao, facet/small multiples, direct label | Rang badhana hal nahi hai |

**Hamara measured haal (n × mode, 6 seed-hues, min CVD ΔEOK range):**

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

Matlab: **n≤7 par hamara generator sach me achha hai** (sab pass, margin
ke saath). n=8 kinare par hai — seed par nirbhar. n≥10 par 0.07 floor is
gamut/L-band me mumkin hi nahi. Salah: default n=6 ya 7 rakho; n=8
"best effort + separation report" label ke saath; n>8 API se hatao ya
"unsafe, label lazmi" warning ke saath do. Solver ka hard-coded 8
(`solver:797`) default seed par hi fail deta hai — ye sabse pehle badlo.

**Generator ki aur kamzoriyaan (challenge):**

- Candidate pool 36 golden-angle hues × 3 L = 108 candidates; greedy
  maximin local optimum par rukta hai. Pool bada karna (hue step 5°,
  L bands 4, chroma 2 levels) sasta hai aur n=8 pass rate badhayega.
  UNKNOWN kitna — measure karke hi bolo.
- Objective authored + teeno CVD ko barabar weight deta hai; tritan ko
  kam weight do (§2.1) to protan/deutan margin badhega.
- Background contrast objective me hai hi nahi (D4) — L=0.68 band light
  mode me 3:1 fail karta hai. Ya band 0.64 tak lao, ya contrast ko
  candidate filter banao (mark vs mode background ≥3:1).
- Seed hue chart-1 hai par exact brand solid nahi (D7) aur chart-8 wahi
  hue dohrata hai. Brand ko exact pehla rang banao (§3.6), aur usi hue
  ko pool se hatao.

### 3.2 Sequential

- **Lightness monotonic lazmi** — ek hi direction, koi reversal nahi.
  Reversal jhoothi boundary banata hai kyunki aankh edge lightness se
  dhoondhti hai. Viridis L* 15→91 monotonic hai; jet/rainbow me lightness
  3 baar direction badalta hai — isliye rainbow mana hai.
  https://www.spatialworkflow.io/map-colour-explained/
- Single-hue (halka→gehra) sabse safe; multi-hue perceptually uniform
  (viridis/cividis family) zyada range deta hai. Cividis khaas taur par
  red-green CVD ke liye optimize hai — normal aur CVD viewer ko lagbhag
  ek jaisa dikhta hai. https://scifigure.org/blog/scientific-color-palettes
- Discrete classes: **5 aaram se, 7 max, 9 hard cap** (ColorBrewer
  sequential 3–9 classes). Class ke beech ΔL barabar rakho (perceptual
  step barabar), data step barabar hona zaroori nahi — legend me break
  values likho.
- Direction: light background par halka=low, gehra=high; dark background
  par ulta (halka=high) taaki "zyada = zyada dikhe" bane rahe. Ek hi
  product me direction kabhi mat badlo.
- Heatmap cell text: har cell par text contrast alag check karo — viridis
  ke 9 steps me white text 4 par, black text 5 par 4.5:1 pass karta hai;
  beech wale steps par dono fail ho sakte hain, wahan label bahar rakho
  ya cell bada karo.
- **Engine me sequential hai hi nahi.** Banana ho to: brand/neutral hue
  par L ramp (OKLCH, monotonic), chroma beech me zyada kinaron par kam,
  5/7/9 class discrete + continuous stops dono export, CVD simulated
  monotonicity test (simulated L bhi monotonic rahe).

### 3.3 Diverging

- Sirf tab jab **meaningful midpoint** ho (zero, target, average).
  Midpoint nahi to diverging palette jhootha midpoint invent karta hai.
- Midpoint neutral halka (gray/cream), asli value par anchored — data
  range ke beech par nahi. Dono arms ke perceptual steps barabar;
  ek arm lamba ho to dusri arm ke rang omit karo, scale mat kheecho
  (ColorBrewer ki salah, upar wala URL).
- Hue pair: **blue–orange ya purple–orange** CVD-safe; red–green
  diverging mana (deutan me dono arm ek ho jate hain); red–blue chalega
  par red arm protan me gehra hoga — lightness ladder dono arm par
  symmetric rakho taaki order bache.
- Classes: odd number (5/7/9/11), beech wali class midpoint. ColorBrewer
  diverging 3–11 classes, zyadaatar colorblind-safe (RdYlGn, Spectral
  nahi).
- **Engine me diverging bhi nahi hai.** Semantic danger/success se
  red-green diverging banana sabse aam galti hogi — banana ho to
  info(blue)–warning(orange) arm default rakho.

### 3.4 Heatmap khaas rules

- Sequential ya diverging hi chalega, categorical kabhi nahi.
- Cell ke beech 1px gap/border background rang ka — adjacent cells ka
  contrast 3:1 aapas me mumkin nahi (gradient hai), isliye separator +
  legend + hover/label hi pehchan hai. WCAG 1.4.11 adjacent rule
  touching segments (pie/stacked) par lagta hai; heatmap me separator
  wahi kaam karta hai.
- Scale anchor: vmin/vmax fixed rakho panels ke paar; har panel apna
  scale = jhoothi tulna.
- Missing data = alag neutral pattern/grey + legend entry, scale ka
  rang kabhi nahi (Tol pale grey `#DDDDDD` missing ke liye deta hai).

### 3.5 Chart rules (palette se aage)

- **Rang akela signal kabhi nahi** (WCAG 1.4.1): direct label, marker
  shape, dash pattern, ya table — ek lazmi. Legend akela kaafi nahi jab
  series zyada hon; line ke aakhir me direct label best hai.
- Marks ≥3:1 background se; touching segments (pie, stacked bar) aapas
  me 3:1 ya separator; crossing lines ko aapas me 3:1 nahi chahiye.
- Gridline/axis: padhne ke liye zaroori ho to 3:1, warna halki chalegi
  par tick label text 4.5:1 hamesha.
- Status chart (success/warning/danger) me semantic rang + icon/label;
  categorical palette se status mat banao, aur status rang categorical
  series me mat ghusao — matlab ghul jayega. Atlassian ke alag
  `color.chart.success/warning/danger/information` (+`.bold`) tokens
  yahi karte hain.
- Highlight ek series ko karna ho to baaki neutral grey (`color.chart.neutral`
  wala tareeka), sab ko rang-biranga karke ek ko chillana mat banao.
- Benchmark palettes se seekh: Okabe-Ito 8 (black samet) min CVD ΔEOK
  0.076 hamare model se; Tol Bright 7 ka 0.033 (tritan pair blue–green),
  Tol Muted 9 ka 0.052, Tol Vibrant 7 ka 0.061. Matlab mashhoor
  "colorblind-safe" palettes bhi hamare sakht teeno-CVD 0.07 gate par
  fail hoti hain — ya to gate tritan par naram karo, ya ye maan kar
  chalo ki hamara daava unse sakht hai aur n≤7 par hi rakho.
  Okabe-Ito hex: `#E69F00 #56B4E9 #009E73 #F0E442 #0072B2 #D55E00
  #CC79A7 #000000` — note karo yellow `#F0E442` white par 1.32:1 hai,
  mark ke roop me fail; palette safe hona aur har rang ka background
  contrast alag baat hai (D4 wali galti wahan bhi hai).

### 3.6 Colorblind-safe ordering + brand color in charts

- **Ordering:** Sequence fixed rakho; pehle 3 rang sabse door-door rakho
  (zyadaatar chart 2–4 series ke hote hain) — greedy maximin ye khud
  karta hai ✅. Category ko rang assignment data order se nahi, category
  identity se bandho (ek category = hamesha wahi rang, har chart me) —
  ye token se aage ki app-level zimmedari hai, doc me likho.
- **Brand rang chart me:** Ek series wala chart = brand rang
  (`color.chart.brand` wala rule). Multi-series me brand pehla rang ho
  sakta hai **agar** (a) exact brand solid ho, aadha-milata rang nahi,
  (b) background contrast ≥3:1 pass kare, (c) baaki series usse CVD
  distance rakhen. Brand hue semantic zone me ho (lal brand) to chart-1
  danger jaisa lagega — wahan brand ko chart se bahar rakho, neutral +
  categorical use karo. Brand rang ko status matlab kabhi mat do.
- Hamara haal: chart-1 brand hue ka naya rang hai (exact nahi), chart-8
  wahi hue dohrata hai — dono theek karo (D7).

### 3.7 CVD diagnostics challenge (validator)

Abhi: semantic solids, teeno CVD, ek threshold, warning-only, fix =
icon/label salah. Hona chahiye:

1. Do-tier severity (fail <0.04, warn <0.07) — §2.3.
2. Scope badhao: semantic text steps (11) aapas me, brand solid vs
   semantic solids CVD me, chart series min separation (passes=false
   diagnostic bane, chupa na rahe), marks vs background contrast.
3. Tritan warning-only label ke saath (approximate model + rare).
4. Severity 0.6 preview number bhi report me (aam user ka haal), gate
   1.0 par hi rahe.
5. Fix salah me lightness ladder ka number do ("warning ko ΔL +0.10
   halka karo") — sirf "icon lagao" aadhi salah hai jab solver khud
   rang bana raha hai.

---

## 4. Phase 8 — Token architecture

### 4.1 Teen layers — primitive → semantic → component

| Layer | Kya hai | Example | Kaun use kare | Badalne ka asar |
|---|---|---|---|---|
| Primitive (reference/base/global) | Raw scale, matlab nahi | `color.primary.9`, `color.neutral.12` | Sirf semantic layer | Sab jagah asar — dhyaan se |
| Semantic (alias/functional/system) | Matlab wala naam, primitive ko alias | `color.text`, `color.background.brand.bold` | Components, app code | Ek jagah badlo, theme badla |
| Component | Ek component ke hisse | `button.primary.background.hovered` | Sirf wahi component | Sirf wahi component |

Teeno bade systems yahi karte hain, naam alag hain: Material
ref→sys→comp, Fluent global→alias→component, Primer base→functional→
component/pattern. Primer saaf kehta hai base tokens direct use kabhi
nahi, functional hi API hai
https://github.com/primer/primitives/blob/HEAD/contributor-docs/design/color-scales.md ;
Fluent alias layer par theming hoti hai, components alias consume karte
hain https://fluent2.microsoft.design/color-tokens

**Hamara haal:** Primitive mazboot (8×12 + on-solid). Semantic aadha aur
adapter-bhinn (D11–D13). Component layer gayab (D14). Sabse bada risk:
user primitive seedha use karega kyunki semantic set chhota hai — phir
rebrand/theme change me har jagah haath lagega. Semantic set ko pehle
pura karo (ek canonical list, saare adapters wahi), component tokens
baad me (button/input/card/badge/alert ke ~30 tokens kaafi hain shuru me).

**Canonical semantic list (proposed, CSS/DTCG dono me ek):**
background, surface, surface-subtle, surface-hover, surface-active,
surface-strong, border-subtle, border, border-strong, text, text-muted,
text-disabled, text-inverse, brand, brand-hover, brand-active, on-brand,
brand-subtle, brand-text, brand-border, link, focus, aur har semantic
family (success/warning/danger/info) ke liye: solid, solid-hover,
on-solid, subtle, text, border — kul ~45 tokens. Chart: chart-1..8,
chart-brand, chart-neutral, chart-success/warning/danger/info.
Ye list abhi ke CSS set ka superset hai; DTCG ko is tak badhana hai.

### 4.2 Naming grammar compare — Atlassian vs Radix vs Material (+Primer/Fluent)

| System | Grammar | Example | Taakat | Kamzori |
|---|---|---|---|---|
| Atlassian | `color.<property>.<role>.<emphasis>.<state>` | `color.background.brand.bold.hovered`, `color.text.subtle`, `color.chart.categorical.1` | Matlab se chuno, look se nahi; emphasis ladder subtlest→boldest; state naam me | Lambe naam; emphasis shabdon ka matlab seekhna padta hai |
| Radix | `<scale>-<step>` (1–12), alpha `<scale>-a<step>` | `--blue-9`, `--blue-a3`, `--accent-contrast` | Step = job (1–2 bg, 3–5 component, 6–8 border, 9–10 solid, 11–12 text); har scale me wahi matlab; alpha+P3 variants | Matlab naam me nahi — step job yaad rakho; semantic alias khud banao (Radix aliasing guide deta hai https://www.radix-ui.com/colors/docs/overview/aliasing) |
| Material 3 | `--md-sys-color-<role>[-container\|-fixed]`, `on-<role>` pair | `--md-sys-color-primary`, `--md-sys-color-on-primary-container`, `surface-container-high` | Har fill ke saath on- pair lazmi — contrast pair me bandha hai; tonal palette se generation | Role list lambi; container/fixed/inverse seekhna padta hai; HCT bina naam hi naam hai |
| Primer | `<fg\|bg\|border>Color-<role>[-muted\|-emphasis]`, component `<comp>-<property>-<state>` | `--fgColor-muted`, `--bgColor-accent-emphasis`, `--button-primary-bgColor-hover` | Property pehle — CSS me dhoondhna aasan; muted/emphasis do hi level, simple | fg/bg sankshipt naam naye logo ko samjhane padte hain |
| Fluent | `color<Scope><Property><Level/State>` camelCase | `colorNeutralForeground1`, `colorBrandBackgroundHover`, `colorStatusDangerForeground1` | Scope (Neutral/Brand/Status) saaf; level number emphasis deta hai | CamelCase CSS var me ajeeb; number ka matlab (1 sabse mazboot) ulta lag sakta hai |

Sources: Atlassian https://atlassian.design/foundations/color/data-visualization-color
aur token examples https://atlassian.design/components/tokens/examples ;
Radix https://www.radix-ui.com/colors aur
https://www.radix-ui.com/themes/docs/theme/color ; Primer upar wala URL;
Fluent upar wala URL. Material role list research-notes §5.11 me hai,
m3.material.io se build time par re-verify UNKNOWN (§9).

**Hamare liye salah:** Apna grammar Atlassian ke kareeb rakho kyunki
semantic matlab wahi sabse saaf hai, par naam chhote rakho:
`color.<property>.<role>[.<emphasis>][.<state>]` jahan property =
background/text/border/icon/chart. Primitive Radix-style step rakho
(jo hai, sahi hai). Component: `<component>.<part>.<state>`. Ek grammar
document banao — abhi har adapter apna naam invent karta hai, canonical
naam kahin likha nahi hai. Yahi D11 ki jad hai.

### 4.3 DTCG 2025.10 — exact schema

Status: Final Community Group Report (2025-10-28), **W3C Standard nahi**,
Standards Track par nahi — ye imaandari har jagah likho.
Color module: https://www.w3.org/community/reports/design-tokens/CG-FINAL-color-20251028/
Format module: https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/
Resolver module: https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/

**Color object exact schema:**

| Field | Required | Type | Rule |
|---|---|---|---|
| `$type` | token ya parent group par | `"color"` | Type guess karna mana hai; inherit hota hai |
| `$value.colorSpace` | haan | string, 14 me se ek | `srgb`, `srgb-linear`, `hsl`, `hwb`, `lab`, `lch`, `oklab`, `oklch`, `display-p3`, `a98-rgb`, `prophoto-rgb`, `rec2020`, `xyz-d65`, `xyz-d50` |
| `$value.components` | haan | array, exactly 3, number ya `"none"` | Range CSS Color 4 ke hisaab se: oklch L 0–1 C ≥0 H degree; srgb 0–1; lab L 0–100; hsl S/L 0–100. `"none"` = missing/powerless (achromatic hue) |
| `$value.alpha` | nahi | number 0–1 | Na ho to 1 maano |
| `$value.hex` | nahi | string `#rrggbb` | Sirf 6-digit sRGB fallback; alpha hex me nahi jayega |

**Format rules:** token = `$value` wala object; naam `$` se shuru nahi,
`{ } .` naam me nahi; `$description`, `$deprecated` (true/false/string),
`$extensions` (vendor key, reverse-domain; na samjhe to preserve karo),
group par `$extends` (inheritance, cycle error), `$root` (group ka base
token). Object ek saath token aur group nahi ho sakta.

**Alias rules:** `"$value": "{color.primary.9}"` — pura token reference,
value copy nahi. Chain chalti hai, cycle error hai. Alias ka `$type`
referenced token se aata hai. `$ref` JSON Pointer form
(`{"$ref": "#/color/primary/9/$value"}`) part-of-value ke liye hai —
tool support patla, hum curly-brace hi emit karen (karte hain ✅).
Alias semantic→primitive hi rakho; semantic→semantic chain 2 se zyada
mat badhao (debug mushkil); primitive→primitive alias kabhi nahi.

**Resolver exact schema:**

| Field | Required | Rule |
|---|---|---|
| `$schema` | nahi (salah hai) | `https://www.designtokens.org/schemas/2025.10/resolver.json` |
| `name` | nahi | System ka naam |
| `version` | haan | Sirf `"2025.10"` valid hai — ye schema version hai, tumhare system ka version nahi |
| `description` | nahi | |
| `sets` | nahi | Har set: `{ "sources": [ { "$ref": "file.tokens.json" } ] }` — hamesha shamil; sources ke andar baad wala jeet-ta hai |
| `modifiers` | nahi | Har modifier: `{ "contexts": { "light": [...sources], "dark": [...] }, "default": "light" }` — ek samay par ek hi context; kam se kam 1 context (2+ salah); modifier set ko include kar sakta hai, dusre modifier ko nahi |
| `resolutionOrder` | **haan** | `[ { "$ref": "#/sets/core" }, { "$ref": "#/modifiers/theme" } ]` — merge order; baad wala conflict me jeet-ta hai |

Output = modifiers ke contexts ka cross-product (4 theme × 2 brand = 8
permutations). Modifiers orthogonal rakho — theme aur brand dono ek hi
token set karen to result order par nirbhar hoga, galti pakki.
Source: Terrazzo resolver guide https://terrazzo.app/docs/guides/resolvers/

**Hamara resolver** (`core-adapters.ts:246-266`) is schema par sahi hai:
sets.core = semantic file, modifiers.theme = 4 primitive files,
resolutionOrder core→theme. Ek sudhaar: semantic alias primitive ko
point karta hai aur primitive modifier me aata hai — merge ke baad alias
resolve hota hai, ye sahi pattern hai. Par semantic file akeli kholo to
alias dangling hain — flat per-mode files isiliye saath jati hain ✅.
Kami: chart/component tokens resolver me hain hi nahi (D13/D14), aur
brand modifier ka raasta documented nahi.

### 4.4 CSS variables strategy

- Naam: `--color-<role>` semantic ke liye, `--color-<family>-<step>`
  primitive ke liye. Ek prefix, hamesha. (Abhi yahi hai ✅)
- Value: OKLCH primary; jahan purana browser chahiye wahan hex line pehle,
  OKLCH baad me (cascade fallback). Abhi semantic hex-only hai (D12) —
  semantic ko bhi OKLCH karo, ya behtar: semantic var primitive var ko
  reference kare (`--color-brand: var(--color-primary-9)`) taaki ek hi
  sach rahe aur mode remap sirf primitive par lage. **Ye sabse bada
  sudhaar hai:** abhi har mode block me saari values dobara likhi jati
  hain (tokens.css 678 lines, 30.7 KB measured); alias-var strategy se
  semantic block ek baar, mode block sirf primitive — file chhoti,
  galti kam.
- Mode selector: `:root` light, `:root[data-theme="dark"]` aadi (abhi
  hai ✅) + `@media (prefers-color-scheme: dark)` default jab user ne
  choice na ki ho — abhi ye nahi hai, app ko data-theme lagana padta hai.
  `color-scheme: light/dark` bhi set karo (scrollbar/form control sahi
  rang lete hain) — abhi gayab hai.
- Alpha variant alag token (`--color-primary-a3` Radix style ya
  `color-mix()` se derived) — `opacity` hack nahi. Abhi alpha scale hai
  hi nahi; state layer/overlay ke liye chahiye hoga.
- Forced-colors: `@media (forced-colors: active)` me semantic tokens ko
  system colors par map karo — Canvas/CanvasText (page/text),
  ButtonFace/ButtonText/ButtonBorder (control), Field/FieldText (input),
  Highlight/HighlightText (selected), LinkText (link), GrayText
  (disabled sirf), Mark/MarkText. Pair hamesha saath rakho
  (Highlight ke saath HighlightText). `forced-color-adjust: none` sirf
  wahan jahan rang hi data hai (chart swatch) aur label saath ho.
  Source: CSS Color Adjustment spec
  https://drafts.csswg.org/css-color-adjust/#pages-supported-color-scheme
  Hamara block aadha hai (D19): chart duplicates hatao — forced-colors me
  8 series rang se alag ho hi nahi sakti, wahan pattern/label hi raasta
  hai, token me jhoothi alag pehchan mat do; chart tokens ko
  CanvasText/Highlight/GrayText/LinkText ke 4 par rakho aur doc me
  "forced-colors me direct label lazmi" likho.

### 4.5 Tailwind v4 `@theme` dark strategy

Official docs (is round me verify hue): `@theme` me `--color-*`
namespace se color utilities banti hain aur CSS variables bhi emit hote
hain; theme variables top-level hi honge, selector/media ke andar nest
nahi honge https://tailwindcss.com/docs/theme

Teen raaste hain, ek chuno aur document karo:

1. **Var remap (hamara current):** `@theme` me light values, phir
   `:root[data-theme="dark"]` me wahi `--color-*` remap. Utilities
   `var(--color-*)` use karti hain isliye rang badal jata hai. Kami:
   `dark:` variant OS follow karta hai — **`@custom-variant dark
   (&:where([data-theme="dark"], [data-theme="dark"] *));` jodna lazmi
   hai** taaki dono ek hi switch par chalen.
2. **`@theme inline` + semantic vars:** `:root`/`.dark` me raw semantic
   vars, `@theme inline { --color-surface: var(--surface); }` — value
   var reference ho to `inline` lazmi hai, warna Tailwind `:root` par
   resolve kar dega aur nested override nahi chalega. Shadcn yahi karta
   hai. Ye raasta semantic-first hai — primitive utilities kam, matlab
   wali utilities zyada (`bg-surface`, `text-muted`).
3. **Sirf `dark:` variant:** har jagah `bg-white dark:bg-zinc-950` —
   token system ka fayda khatm, mana karo.

Salah: Raasta 1 rakho (primitive + semantic dono utilities milti hain),
`@custom-variant` jodo, HC modes ke liye bhi variant do ya doc me saaf
likho ki HC sirf token remap se chalega. Naam ki dikkat: `--color-text`
se `text-text` utility banti hai, `--color-border` se `border-border` —
ajeeb par chalta hai; semantic naam `foreground`/`line` rakhne se
`text-foreground` saaf padta hai — ye breaking rename hai, version ke
saath hi karo (§4.8). `--color-*: initial` se default Tailwind palette
band karna ek option hai jab brand lock chahiye — default mat karo,
user ki marzi.

### 4.6 MUI mapping — official values ke saath

MUI palette ke 4 token/intention: `main` (lazmi), `light`, `dark`,
`contrastText` — na do to MUI khud banata hai: light/dark `tonalOffset`
(default 0.2) se luminance shift karke, contrastText
`contrastThreshold` (default **3**, 3:1) se
https://mui.com/material-ui/customization/palette/

**Official MUI default values (light) — hamare export se tulna ke liye:**

| Token | MUI official | Hamara (seed `#2563eb` light) | Verdict |
|---|---|---|---|
| primary main/light/dark/contrastText | `#1976d2` / `#42a5f5` / `#1565c0` / `#fff` | `#2762e2` / `#6c8dcd` / `#1855dc` / `#f8fcff` | main/dark theek; light desaturated (step-8) |
| grey 50…900 | `#fafafa #f5f5f5 #eeeeee #e0e0e0 #bdbdbd #9e9e9e #757575 #616161 #424242 #212121` | neutral ramp se, 400→step6, 500→step8 (jump), 700/800 lagbhag ek (`#616972`/`#5d636a`) | Scale ka shape bigda hai — grey monotonic barabar step wala hona chahiye, apni alag L ladder se banao, 12-step se utha kar nahi |
| grey A100/A200/A400/A700 | `#f5f5f5 #eeeeee #bdbdbd #616161` | `#e8eff5 #d5dde5 #828991 #616972` | A100=200 duplicate hamara bhi, MUI ka A100=100 hai — accent grey asal me zyada saturated hota hai, hum neutral hi de rahe hain |
| text primary/secondary/disabled | `rgba(0,0,0,0.87)` / `0.6` / `0.38` alpha | solid `#32363a` / `#5d636a` / `#828991` | Alpha vs solid: MUI alpha unknown bg par composite hota hai; hamara solid sirf apne bg par sahi. Alpha do: neutral-12 ko alpha ke saath |
| background default/paper | `#fff` / `#fff` (light); dark dono `#121212` order | `#f9fcff` / `#f1f6fb` (paper gehra ❌); dark `#050709`/`#080b0e` (paper halka ✅) | Light me paper default se halka ya barabar rakho |
| divider | `rgba(0,0,0,0.12)` | solid `#c9d1d9` | Alpha do |
| action active/hover/selected/disabled/disabledBackground/focus | `rgba(0,0,0,0.54)` / `0.04` / `0.08` / `0.26` / `0.12` / `0.12` + opacity fields 0.04/0.08/0.38/0.12/0.12 | solid hex, opacity fields gayab | Sabse bada MUI deviation (D16) — alpha + opacity fields dono do |
| contrastThreshold / tonalOffset | 3 / 0.2 | 4.5 / 0.2 | 4.5 accessibility ke liye behtar hai par note likho; tonalOffset explicit light/dark ke saath bekaar hai, hatao ya rakho to wajah likho |

Source: MUI default theme viewer
https://mui.com/material-ui/customization/default-theme/?expand-path=$.palette.primary
aur palette docs upar wala URL. Dark official: text
`rgba(255,255,255,0.87/0.6/0.38)`, divider `rgba(255,255,255,0.12)`,
action active `rgba(255,255,255,0.56)`, hover `0.08`, selected `0.16`
order ke hain — exact dark numbers build time par default-theme viewer
se dobara verify karo (UNKNOWN list me hai).

**contrastText ka sach:** Hamara on-solid max-ratio chun-ta hai, isliye
error/warning/info/success par gehra text (`#100706` order) aata hai
jabki MUI convention white hai. Number hamare haq me hai: error main
`#ef3231` par gehra text 4.90:1, white 4.06:1 (AA fail). Matlab hamara
solid itna halka hai ki white text AA pass nahi karta — ya solid gehra
karo (lightness ladder §2.4 yahi bhi theek karega) ya gehra text rakho
aur doc me wajah likho. Chup-chaap white dena galat hoga.

**light/dark banane ka sahi tareeka:** Step-8/10 uthaana band karo.
`light` = main ka L +0.08–0.12, chroma thoda kam; `dark` = L −0.08–0.12
— ek hi hue family me tonal shift, MUI ke tonalOffset wale iraade ke
kareeb. Dark mode me bhi light main se halka, dark main se gehra hi
rahe (abhi luminance-sort ye guarantee deta hai, par rang bigaad kar).

### 4.7 Style Dictionary pipeline

Style Dictionary token compiler hai: source files merge → references
resolve → per-platform transforms (naam/value) → formats (CSS vars, JS,
Android, iOS, Compose…) https://styledictionary.com/info/tokens/
DTCG format v4 se first-class hai; **2025.10 ka full support abhi work
in progress hai v5 me** — unki apni docs ye kehti hain
https://styledictionary.com/info/dtcg/ Isliye:

- Hamara DTCG export Style Dictionary ka input ban sakta hai, par color
  object (oklch components) aur resolver dono par tool support uneven
  hai — flat per-mode files hi aaj ka bharosa hain (hum dete hain ✅).
- Pipeline salah: engine → DTCG (canonical) → Style Dictionary (user ke
  platform outputs) — hum har platform ka adapter khud na banayen;
  CSS/Tailwind/MUI/dataviz humare native rahen, baaki SD par chhodo.
  Custom transform ek lagega: oklch color object → platform value.
- `outputReferences: true` se CSS me `var()` reference bachega — semantic
  alias var strategy (§4.4) ke saath yahi chahiye.
- Config example §5.8 me hai (JSON, parse-valid). Dhyaan: SD config
  asal me JS/JSON5 bhi hota hai; JSON form sabse portable hai.

### 4.8 Versioning / breaking-change rules

Token API hai — naam badalna breaking hai, value badalna bhi ho sakta hai.

| Change | Semver | Wajah |
|---|---|---|
| Naya token joda | minor | Purana code chalta rahega |
| Token ka naam badla / hataya | **major** | Consumer ka code tootega |
| Semantic alias ka target badla (matlab wahi) | minor, changelog me ΔE ke saath | Dikhega alag, matlab wahi |
| Primitive value shift ΔEOK ≤0.02 | patch | JND order, koi nahi dekhega |
| Primitive value shift ΔEOK >0.05 | minor + visual changelog | Brand rang badla mehsoos hoga |
| Step ka job badla (step-9 ab solid nahi) | **major** | Har jagah matlab badal gaya |
| Mode joda (naya theme) | minor | |
| Default mode badla | **major** | |
| Export file ka naam/shape badla | **major** | Build script tootegi |

- Har export me `version` field rakho (plain JSON me gayab hai D26;
  DTCG me `$extensions` me apna version dalo, resolver `version` schema
  ka hai, system ka nahi — dono alag rakho).
- Deprecation: pehle `$deprecated: "use color.text instead"` ke saath
  ek minor cycle rakho, phir major me hatao. CSS me purana var naye ka
  alias bankar rahe (`--old: var(--new)`).
- Diff report (`diffSystems`) ko semantic + chart + alias target tak
  badhao (D27) — wahi changelog ka source bane, haath se likha changelog
  jhooth bolta hai.
- Golden files: har adapter ka snapshot test; snapshot badle to diff
  review lazmi — chup-chaap accept nahi.

### 4.9 Governance

- **Ek canonical token list** (naam + matlab + layer) ek file me; adapter
  usi se bane, apna naam invent na kare. Naya token = list me pehle,
  phir adapters me.
- **Pair contracts:** har semantic token ke saath likho kis bg par chalega
  aur min contrast kitna (text 4.5, large/icon/border 3, chart mark 3).
  Token akela pass/fail nahi hota, pair hota hai.
- **Naam review:** grammar (§4.2) se bahar naam reject; matlab wala naam
  rakho, look wala nahi (`brand` haan, `blue` semantic me nahi).
- **Ownership:** primitive solver ka, semantic design ka, component
  component-owner ka. Semantic target badalna design review se guzre.
- **Honesty label har export me** (abhi hai ✅) — mapping ko native mat
  bolo, loss report do (Figma wala tareeka sab par lagao: jo gira, likho).
- **Accessibility gate release par:** CVD diagnostics fail (ΔE<0.04) ho
  to release note me likho ya fix karo — chupana mana hai.

---

## 5. Har export ka chhota example (parse-valid)

Neeche ke saare JSON blocks `node JSON.parse` se validate hue hain —
result §5.10 me. CSS/Tailwind blocks JSON nahi hain, unpar parse lagu
nahi. Values seed `#2563eb` wale measured export se li gayi hain jahan
mumkin tha.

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

### 5.3 MUI colors.json (sudhra hua roop — alpha + opacity ke saath)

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

### 5.6 Semantic JSON (flat, ek mode)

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

### 5.7 Plain system JSON (chhota roop — version ke saath)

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

### 5.9 Baaki mapping exports — ek-ek line ka sach

| Export | Shape | Verdict |
|---|---|---|
| Material | `schemes.{mode}.{role}: hex` | Partially sahi — D20 direction galti, state layer alpha nahi |
| Fluent | CSS vars `--colorNeutralForeground1` aadi | Partially — D21 duplicates/gaps |
| Primer | CSS vars `--fgColor-*` aadi | Partially — D23 pair gayab |
| Atlassian | JSON `modes.{mode}.{"color.text": hex}` | Partially — D22 chart gayab |
| Apple | `.colorset/Contents.json` appearances ke saath | Partially — D24, Xcode compile verify UNKNOWN |
| Compose | `Color(0xFFRRGGBB)` objects per mode | Partially — D24 semantic nahi |
| Figma | variables-shaped JSON + lossReport | Partially — D25; asal import DTCG se hoga |
| Diff | `diffSystems` report | Partially — D27 semantic invisible |

### 5.10 JSON parse validation result

- Engine ke asal exports (seed `#2563eb`, 13 adapters, 30 files):
  har `.json` file `JSON.parse` **OK** — mui colors.json, dtcg 4
  primitive + semantic + resolver, plain JSON, dataviz.json, material,
  atlassian, apple 11× Contents.json, figma-variables.json.
- Is document ke JSON examples (§5.3–5.8): extraction script se har
  ```json block `JSON.parse` — result checklist me darj hai.

---

## 6. Current exports — correct / partially / wrong + migration cost

| Export | Verdict | Sabse badi baat | Migration cost |
|---|---|---|---|
| CSS | Partially correct | Semantic hex + har mode me full duplication; alias-var strategy se aadhi file | **Medium** — var naam wahi rahenge, value reference banegi; consumer ko farak nahi, snapshot badlega |
| Tailwind | Partially correct (ek bug ke saath) | `@custom-variant` gayab (D18) | **Chhota** — ek line jodo; user ka `dark:` ab data-theme follow karega (behavior change, note likho) |
| MUI | Partially correct | light tonal nahi, alpha/opacity gayab, paper ulta (D15–D17) | **Medium** — values badlenge (visual), shape wahi; alpha values MUI components me sahi composite hongi |
| DTCG + resolver | Correct shape, partial content | Semantic 16 hi hai, chart/component nahi (D13) | **Chhota-medium** — token jodna minor hai; naam canonical list se milao |
| Plain JSON | Partially correct | version field nahi (D26) | **Chhota** — field jodo, minor |
| Dataviz | Partially correct | passes=false chupa hai CSS me; sequential/diverging nahi; HC nahi | **Medium-bada** — naye palette types naya kaam hai; warning jodna chhota |
| Material/Fluent/Primer/Atlassian | Partially (mapping label sahi) | D20–D23 gaps | **Chhota** har ek — mapping table sudharna hai |
| Apple/Compose/Figma | Partially | D24–D25 aadha system | **Medium** — semantic layer jodna |
| Categorical generator | n≤7 correct, n=8 kinara, n≥10 wrong daava | Default 8 fail ho sakta hai | **Chhota** — default 7, pool bada, contrast filter |
| Semantic CVD | Wrong agar "safe" bola jaye; warning ke saath imaandaar | warning–danger deutan 0.010 | **Bada** — solver me lightness ladder, saare solids ke L badlenge, contrast contracts dobara solve, visual change har jagah. Par yahi asal fix hai |

Migration ka order: pehle chhote (Tailwind variant, JSON version,
dataviz warning, categorical default 7), phir medium (CSS alias-var,
MUI alpha/tonal, DTCG semantic pura), aakhir me bada (semantic lightness
ladder + sequential/diverging). Bada wala ek hi round me karo, aadha-aadha
nahi — solids ke L badalte hi saare snapshot badlenge, ek baar review
karke khatm karo.

---

## 7. Checklist

- [x] Existing spec §7/§8 + research-notes §3–§5 audit, deviations D1–D30 file+line ke saath
- [x] Engine read-only run: 6 seeds, categorical n=2..12 × 6 hue × 2 mode, semantic CVD pairs, 13 adapters export
- [x] Prevalence numbers sourced (NCBI/Webvision, Machado abstract)
- [x] Machado vs Brettel vs Viénot accuracy/seema, tritan approximate wajah
- [x] Semantic ΔE floor 0.07 ki wajah + Okabe-Ito benchmark 0.076 + do-tier salah
- [x] Lightness separation strategy (ΔL 0.08–0.10 ladder)
- [x] Categorical/sequential/diverging/heatmap rules numbers ke saath
- [x] Chart rules, ordering, brand-in-chart rules
- [x] Token layers, naming grammar compare (Atlassian/Radix/Material/Primer/Fluent)
- [x] DTCG color object + alias + resolver exact schema
- [x] CSS strategy, Tailwind v4 dark strategy (official docs verify), MUI official alpha values
- [x] Style Dictionary pipeline + uski 2025.10 seema
- [x] Versioning/breaking rules, governance
- [x] Har export ka chhota example; JSON blocks parse-validate (script result neeche)
- [ ] Machado intermediate severity matrices (0.1–0.9) primary se transcribe — pending, is round me nahi hua
- [ ] Brettel cross-check implementation — research salah hai, code nahi
- [ ] Sequential/diverging generator — design rules diye, code nahi
- [ ] MUI dark official exact values default-theme viewer se dobara verify — pending

## 8. Contradictions

- **C1 DTCG resolver version:** Spec §8.1/§13 me `2025.10` vs `2025-10-01`
  vs `2025-11-01` ka jhagda darj hai. Is round me Terrazzo docs saaf kehte
  hain ekmatra valid value `2025.10` hai aur schema URL bhi wahi hai.
  Verdict: hamara emit sahi hai; spec ka UNKNOWN band karo. (Spec report
  ke andar ki purani inconsistency ab bhi kahin ho sakti hai — schema hi
  asal kasauti hai.)
- **C2 Categorical lightness:** Spec §7.4 "lightness takreeban barabar"
  (ColorBrewer qualitative salah) vs code ke 3 L bands vs CVD-safety ki
  lightness separation. Verdict: bands jeeten, spec update ho — maksad
  yahan CVD pehchan hai, sirf "koi chillaye nahi" nahi.
- **C3 Mashhoor palettes vs hamara gate:** Okabe-Ito 0.076 pass, Tol
  Bright/Muted/Vibrant hamare teeno-CVD 0.07 gate par fail. Ya to woh
  palettes "safe" nahi hain, ya hamara tritan weight zyada hai. Verdict:
  tritan approximate + rare hai, gate protan/deutan par rakho, tritan
  warning-only — tab Tol palettes ka haal bhi samajh aata hai.
- **C4 MUI contrastText:** MUI convention white vs hamara max-ratio gehra
  text. Number hamare haq me (white AA fail), convention MUI ke haq me.
  Verdict: solid gehra karo (ladder) to dono khush; tab tak gehra text +
  wajah likhi hui.
- **C5 Surface ka matlab:** CSS surface=neutral-1, DTCG/MUI surface/paper=
  neutral-2, Material surface=neutral-1. Ek naam, do matlab — canonical
  list (§4.1) se ek karo: background=1, surface=2 salah hai (card page
  se alag dikhe), Material mapping apne role ke hisaab se alag rahe to
  note likho.
- **C6 Tailwind dark:** Research-notes `@theme inline` kehta hai, code
  var-remap karta hai. Dono valid hain; code wala rakho par
  `@custom-variant` jodo, notes update karo.

## 9. UNKNOWN

- Machado intermediate severity (0.1–0.9) matrices primary paper/thesis
  se transcribe pending — bina iske severity dial nahi banega.
- Brettel vs Machado ka hamare solids/palette par asal farak — cross-check
  code bane tabhi number milega.
- Categorical pool bada karne se n=8 pass rate kitna badhega — measure
  kiye bina daava nahi.
- MUI dark mode ke exact official alpha values (action/text/divider) —
  default-theme viewer se build time par verify.
- Material 3 role list ka current version m3.material.io se re-verify
  (research-notes §5.11 ka purana UNKNOWN ab bhi khula hai).
- Apple `.colorset` appearances format Xcode compile se verify nahi hua.
- Figma DTCG import me OKLCH color object ka current support — help
  center list badal sakti hai.
- Style Dictionary v5 me DTCG 2025.10 color object + resolver support ki
  exact seema — unki docs "work in progress" kehti hain, version pin
  karke test karna hoga.
- Acquired CVD ki asal prevalence user base me — congenital numbers se
  zyada hogi, pakka number nahi.
- Semantic lightness ladder ke exact L numbers — solver contrast
  contracts ke saath solve karke hi pakke honge, §2.4 ke numbers
  direction hain, final nahi.
- Tailwind `@theme` variables ka emission rule (sab emit hote hain ya
  sirf used) — official docs se is round me pakka nahi hua; file size
  ka daava isiliye nahi kiya.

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
