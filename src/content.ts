// Understand-section content and mood presets.
//
// Confidence labels are part of the content, not decoration: "law" means a
// normative standard or physical fact, "measured" means an empirical result
// with a method, "heuristic" means a design convention that works in
// practice but is not science. Mood presets are heuristics by definition.
import type { SystemConfig } from './engine';

export type Confidence = 'law' | 'measured' | 'heuristic';

export interface Law {
  title: string;
  confidence: Confidence;
  body: string;
  implication: string;
}

export const LAWS: Law[] = [
  {
    title: 'Contrast is a property of a pair, never of one color',
    confidence: 'law',
    body: 'WCAG 2.2 measures relative-luminance ratios between a foreground and the surface it sits on: 4.5:1 for normal text, 3:1 for large text and essential non-text graphics. There is no rounding up — 4.499:1 fails a 4.5:1 requirement.',
    implication:
      'This studio validates a declared pair graph (text steps on background steps, borders on surfaces, on-solid text on solids), not colors in isolation.',
  },
  {
    title: 'Color is relative to its surroundings',
    confidence: 'measured',
    body: 'The same swatch looks different on white, on black, and next to a saturated neighbor (simultaneous contrast, described by Josef Albers). Judging a palette as isolated chips systematically misleads.',
    implication:
      'The See section renders a live product preview from the generated roles, and this whole page wears the system, so colors are judged in context.',
  },
  {
    title: 'OKLCH steps look evenly spaced; hex and HSL steps do not',
    confidence: 'measured',
    body: 'OKLCH lightness is perceptual: equal lightness steps look equally spaced across hues, which HSL lightness and RGB mixing do not achieve. That is why the engine authors in OKLCH and treats hex as an encoding.',
    implication:
      'Ramps are solved in OKLCH; hex appears only as the rendered, gamut-mapped output value.',
  },
  {
    title: 'Every ramp step needs a job',
    confidence: 'heuristic',
    body: 'Mature systems (Radix is the clearest published example) assign each of the 12 steps a role: 1–2 backgrounds, 3–5 component surfaces, 6 subtle border, 7 decorative border, 8 strong border / focus, 9–10 solids, 11–12 text. Only step 8 must identify a boundary; steps 6–7 carry an advisory visibility floor, never a failure. A step number is an address; the role is the contract.',
    implication:
      'Components consume roles, and the validator checks the pairs those roles promise — step 11 text on step 1–2 backgrounds, on-solid text on steps 9–10.',
  },
  {
    title: 'Gamut is a physical limit, and badges must tell the truth',
    confidence: 'law',
    body: 'OKLCH can name colors no sRGB screen can show. CSS Color 4 gamut mapping holds lightness and hue and reduces chroma (with a just-noticeable-difference clip acceptance), so the rendered color is duller than the authored one outside gamut.',
    implication:
      'The inspector names each step sRGB, Display P3 only, or Outside Display P3 (with a strip marker only when a step falls outside your target gamut), and the hex shown is the gamut-mapped value a screen actually renders.',
  },
  {
    title: 'Meaning must never ride on color alone',
    confidence: 'law',
    body: 'WCAG 2.2 success criterion 1.4.1 requires that color is not the only visual means of conveying information. Red versus green also collapses for the most common color-vision deficiencies.',
    implication:
      'Status chips and alerts here always pair icon + label + color, semantic hues are reserved, and the Health section simulates protan, deutan, and tritan vision.',
  },
  {
    title: 'Dark mode is re-authored, not inverted',
    confidence: 'measured',
    body: 'A saturated solid that is calm on white vibrates on near-black and often fails contrast in both directions. Dark variants raise lightness toward the hue\u2019s gamut cusp, adjust chroma per hue, tint near-black surfaces, and avoid pure-white text.',
    implication:
      'Light, dark, and both high-contrast modes are solved separately and validated as pairs in each mode.',
  },
  {
    title: 'Each hue has its own gamut cusp',
    confidence: 'measured',
    body: 'The most chromatic in-gamut color sits at a different lightness per hue: yellow peaks light, blue peaks dark. One fixed lightness curve and chroma bell copied across eight families cannot be right for all of them.',
    implication:
      'The solver finds each family\u2019s cusp and normalizes its chroma bell to it, so ramps stay vivid where the gamut allows and honest where it does not.',
  },
  {
    title: 'Contrast works better as an input than as an audit',
    confidence: 'heuristic',
    body: 'Adobe Leonardo\u2019s lesson: give the solver target ratios and let it solve lightness to meet them, instead of generating first and discovering failures in an audit afterwards.',
    implication:
      'Text, border, and on-solid steps are repaired by construction (lightness only, hue held) until the declared contracts pass; pins are never moved, so a pin that breaks a contract is reported, not hidden.',
  },
  {
    title: 'Harmony geometry proposes; meaning and contrast dispose',
    confidence: 'heuristic',
    body: 'Analogous, complementary, triadic and friends are hue-angle recipes. They say nothing about whether a brand hue collides with the reserved danger/warning/success/info meanings, or whether the resulting pairs pass.',
    implication:
      'Harmony picks candidate hues; collision detection and the pair graph have the final say, and the smallest-change fix never moves a semantic anchor.',
  },
  {
    title: 'Brand seeds: maximum three, each with a job',
    confidence: 'heuristic',
    body: 'Primary carries the main action, secondary supports, accent/tertiary highlights under 10% of the surface (about 5% in UI, where proportion usually measures 80-15-5 rather than the classic 60-30-10). Harmony angles propose extra hues — analogous ±30°, complementary 180°, triadic 120° — but hue clash (ΔH ≤ 15° and ΔEOK ≤ 0.14), semantic-zone collision and WCAG contrast have the final say. Neutral is a low-chroma tinted grey from the primary hue; error/warning/info/success are semantic families, never brand roles.',
    implication:
      'Create has Add More up to 3 brand seeds with role assignment, measured clash/contrast checks, computed corrections and 60-30-10 / 80-15-5 proportion previews. A 4th seed stops with a warning instead of competing for the highlight budget.',
  },
];

export interface SystemRow {
  name: string;
  model: string;
  modes: string;
  stance: string;
}

export const BIG_SYSTEMS: SystemRow[] = [
  {
    name: 'Apple (HIG)',
    model: 'Semantic dynamic colors named by purpose; values are system-owned, never hardcode them',
    modes: 'Light / dark × increased contrast, Display P3',
    stance: 'Adapter emits color sets + semantic mapping; it does not copy Apple system values',
  },
  {
    name: 'Microsoft Fluent 2',
    model: 'Global ramp → alias tokens → component tokens; components consume aliases only',
    modes: 'Light / dark / high contrast / brand by remapping aliases',
    stance: 'Mapping of solved roles onto Fluent alias names, labeled as mapping',
  },
  {
    name: 'GitHub Primer',
    model: 'Base scales (0–13) → functional tokens (fg / bg / border / control / button)',
    modes: 'Light, dark, dimmed, high-contrast, colorblind, tritanopia',
    stance: 'Mapping onto Primer functional names, labeled as mapping',
  },
  {
    name: 'Atlassian',
    model: 'Token grammar color.property.role.emphasis.state; choose by meaning, not look',
    modes: 'Light / dark with emphasis subtlest → boldest',
    stance: 'Mapping onto the Atlassian grammar, labeled as mapping',
  },
  {
    name: 'Google Material 3',
    model: 'Seed → HCT tonal palettes → paired roles (primary / on-primary, container / on-container)',
    modes: 'Standard / medium / high contrast schemes',
    stance: 'Role-name mapping only — not HCT generation, never claimed as Material You dynamic color',
  },
  {
    name: 'Meta',
    model: 'No public token standard to target',
    modes: 'Product-specific',
    stance: 'CSS variables / semantic naming only; no Meta compatibility claimed beyond that',
  },
  {
    name: 'Adobe Leonardo',
    model: 'Contrast ratio as input: solve colors to target ratios',
    modes: 'Light / dark themes from ratio targets',
    stance: 'Method adopted (solve to contract), extended with roles, modes, and adapters',
  },
  {
    name: 'Radix Colors',
    model: '12 steps, each with a published job and pair guarantees',
    modes: 'Light / dark, wide-gamut variants',
    stance: 'Role contract adopted; ramps here are solved per seed, not copied scales',
  },
];

export const DECISION_STEPS: { title: string; body: string }[] = [
  {
    title: 'Start from one seed, lock what is non-negotiable',
    body: 'Enter the brand seed. Lock seed, harmony, temperature, or energy before randomizing so exploration never destroys a decision you already made. Pin exact swatches that must survive unchanged.',
  },
  {
    title: 'Pick harmony for candidates, then check collisions',
    body: 'Harmony proposes secondary and accent hues. If a brand family lands in a reserved semantic zone (danger, warning, success, info), Health reports the collision and offers the smallest-change fix.',
  },
  {
    title: 'Read gates, not a score',
    body: 'Health reports pass / warn / fail counts over the declared pair graph, plus the data-viz categorical palette per background (separation, CVD separation, mark contrast, warnings). There is deliberately no numeric health score: an unexplained weighting reads as marketing, gates read as evidence.',
  },
  {
    title: 'Apply fixes, or pin and accept the report',
    body: 'Each diagnostic shows metric versus threshold and, where a safe change exists, an Apply fix button that merges the smallest patch into your config. Pins are never overridden; a breaking pin stays visible as a diagnostic.',
  },
  {
    title: 'Check every mode and simulated vision',
    body: 'Toggle light, dark, and high contrast in the header; dark is re-authored per hue. Check the CVD matrix in Health so semantic solids stay distinguishable without relying on hue alone.',
  },
  {
    title: 'Export through the adapter your stack actually uses',
    body: 'CSS variables, Tailwind, MUI hex, DTCG tokens, JSON, the data-viz categorical palette (with its pass/warn report), or a labeled naming mapping for Material, Fluent, Primer, Atlassian, Apple, Compose, or Figma. The honesty label on each adapter says which kind it is.',
  },
];

export const STANDARDS: { name: string; status: string; body: string }[] = [
  {
    name: 'WCAG 2.2',
    status: 'W3C Recommendation — the legal gate',
    body: 'Contrast ratios and thresholds in Health are WCAG 2.2 exact, with no rounding up. Disabled/inactive components are exempt from contrast requirements, so they are reported as legibility warnings, never gate failures.',
  },
  {
    name: 'CSS Color 4',
    status: 'W3C Candidate Recommendation — not a finished Recommendation',
    body: 'OKLCH, gamut mapping, and deltaEOK follow CSS Color 4. It is stable enough to build on, and this studio says Candidate Recommendation plainly instead of implying a final standard.',
  },
  {
    name: 'CSS Color 5',
    status: 'W3C Working Draft — progressive enhancement only',
    body: 'Relative color syntax, color-mix, and light-dark() may change or be dropped. Nothing in the core engine or its guarantees depends on Color 5.',
  },
  {
    name: 'DTCG 2025.10',
    status: 'Final Community Group Report — not a W3C Standard',
    body: 'The DTCG adapter emits structured color objects, alias references, and a resolver file for modes, per the 2025.10 Format, Color, and Resolver modules. Community Group Reports are not on the W3C Standards Track, and tool support is still uneven, so flat single-mode files are emitted too.',
  },
  {
    name: 'APCA',
    status: 'Excluded from the core — on purpose',
    body: 'APCA is not part of WCAG 2.2, WCAG 3 has not chosen a contrast algorithm, and the APCA license restricts use to web content. No gate or health result here depends on APCA, and nothing claims WCAG 3 compliance. If APCA ships later, it will be a separate optional advisory package with its license note.',
  },
];

export interface MoodPreset {
  name: string;
  outcome: string;
  config: Partial<SystemConfig>;
}

/** Heuristic starting points, labeled as such in the UI. */
export const MOOD_PRESETS: MoodPreset[] = [
  {
    name: 'Fintech Trust',
    outcome: 'Deep blue, calm energy — money that feels safe',
    config: {
      seed: '#1d4ed8',
      harmony: 'analogous',
      neutralTemperature: 'cool',
      energy: 0.85,
    },
  },
  {
    name: 'Health Calm',
    outcome: 'Soft teal, low energy — care without alarm',
    config: {
      seed: '#0e7c7b',
      harmony: 'analogous',
      neutralTemperature: 'cool',
      energy: 0.7,
    },
  },
  {
    name: 'Consumer Playful',
    outcome: 'Bright pink, triadic, high energy — shelf appeal',
    config: {
      seed: '#e84393',
      harmony: 'triadic',
      neutralTemperature: 'warm',
      energy: 1.3,
    },
  },
  {
    name: 'Enterprise Dense',
    outcome: 'Slate mono, low energy — data first, color second',
    config: {
      seed: '#475569',
      harmony: 'mono',
      neutralTemperature: 'cool',
      energy: 0.55,
    },
  },
  {
    name: 'Luxury Minimal',
    outcome: 'Muted brass, warm neutrals, quiet confidence',
    config: {
      seed: '#8a6d3b',
      harmony: 'mono',
      neutralTemperature: 'warm',
      energy: 0.5,
    },
  },
  {
    name: 'Developer Tool',
    outcome: 'Violet split-complementary — terminal energy, readable',
    config: {
      seed: '#7c3aed',
      harmony: 'split',
      neutralTemperature: 'cool',
      energy: 1.05,
    },
  },
];

export const DEFAULT_CONFIG: SystemConfig = {
  seed: '#2563eb',
  harmony: 'analogous',
  neutralTemperature: 'cool',
  energy: 1,
  gamut: 'srgb',
  pins: {},
  locks: {},
};
