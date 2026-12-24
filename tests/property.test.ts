/**
 * Property tests (QA): 1,000 deterministic random seeds per run
 * (BLUEPRINT phase 1 / section 7; 10,000 nightly via CSE_PROPERTY_SEEDS).
 *
 * Seed stream: mulberry32 from color-system-engine/core with a fixed master seed, so a
 * failure reproduces exactly. Every violation records the iteration index
 * and the full config; assertions are NOT weakened to make a run pass —
 * a violation here is a defect report with evidence. The harness streams:
 * one system at a time, capped violation examples plus per-category
 * counts/minima, so the 1,000-seed count never has to shrink for memory.
 *
 * Properties, per generated system (pin-free configs only, because a pin
 * is allowed to break monotonicity/contrast by design and the validator
 * is what reports that):
 *  (a) OKLCH L strictly monotonic INSIDE segments 1-8, 9-10 and 11-12
 *      per family per mode (light descending, dark ascending).
 *      *** WEAKENED GUARANTEE, FLAGGED: this replaces the old strict
 *      full-ramp (1-12) monotonicity. Justification: research report
 *      sections 6/8/14.3 and the solver header — semantic solids sit on
 *      a CVD lightness ladder (warning lightest ... info darkest) and
 *      text steps are band-solved, so the 8->9 and 10->11 role
 *      boundaries may cross by Founder decision; ladder purity loses to
 *      CVD distinguishability and text hierarchy. Segment monotonicity
 *      is the guarantee that remains, and it is asserted strictly. ***
 *  (b) Validator gates.fail === 0 and no declared pair has status 'fail'
 *      (contrast guarantee on the declared pair graph, rendered hex).
 *  (c) Gamut badge truth: inSrgb/inDisplayP3 flags equal core's own
 *      checks on the authored OKLCH; inSrgb implies inDisplayP3; and
 *      inSrgb implies the rendered hex round-trips to the authored
 *      color within deltaEOK 0.02 (the CSS Color 4 JND).
 *  (d) Seed round-trip: random hex -> OKLCH -> hex within deltaEOK 0.02.
 *  (e) Lock invariance + pin exactness on a sampled subset (every 20th
 *      seed): randomConfig keeps every locked field, pins/familySeeds/
 *      gamut survive, and pinned steps render the exact pin hex in all
 *      four modes.
 *  (f) Text bands: step 11/12 contrast on own step 1 (rendered hex)
 *      inside TEXT_TARGET_BANDS[mode], with the validator's own
 *      +/-0.05 tolerance for 8-bit hex quantization (bandDiagnostics
 *      uses the same tolerance; a strict band edge would fail on
 *      quantization alone). Step 12 ratio > step 11 ratio (hierarchy).
 *  (g) Semantic CVD floor: every pair of semantic solids (success,
 *      warning, danger, info step 9, rendered hex) separates by
 *      simulated deltaEOK >= 0.07 under protan, deutan and tritan, in
 *      every mode (report section 8).
 *  (h) Adjacent steps differ by deltaEOK >= 0.02 (one JND) on rendered
 *      hex, including the 8->9 and 10->11 boundaries; step 9 is the
 *      purest step (authored chroma >= every other step's).
 *  (i) New contracts present and gated in every system: focus
 *      (primary.8 on neutral.1/neutral.2/primary.3), placeholder
 *      (neutral.11 on neutral.1/neutral.3) and own-step-3 text
 *      (every family 11/12 on its own step 3) pair results exist in
 *      all four modes and pass; advisory decorative-border pairs
 *      (steps 6/7) exist and never have status 'fail'.
 */
import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  deltaEOK,
  hexToOklch,
  inDisplayP3,
  inSrgb,
  mulberry32,
  oklchToHex,
  simulateCvd,
} from 'color-system-engine/core';
import type { CvdType } from 'color-system-engine/core';
import {
  buildSystem,
  decodeConfig,
  encodeConfig,
  FAMILIES,
  MODES,
  randomConfig,
  TEXT_TARGET_BANDS,
} from 'color-system-engine/solver';
import type { Harmony, NeutralTemperature, SystemConfig } from 'color-system-engine/solver';
import { defaultContracts, validateSystem } from 'color-system-engine/validator';

/** 1,000 per PR; nightly sets CSE_PROPERTY_SEEDS=10000 (CONTRIBUTING.md). */
const SEED_COUNT = Number(process.env.CSE_PROPERTY_SEEDS ?? '1000');
const MASTER_SEED = 0xc0ffee;
const HARMONIES: readonly Harmony[] = [
  'analogous', 'complementary', 'split', 'triadic', 'tetradic', 'mono',
];
const TEMPERATURES: readonly NeutralTemperature[] = ['cool', 'warm', 'brand'];
const SEMANTIC_FAMILIES = ['success', 'warning', 'danger', 'info'] as const;
const CVD_TYPES: readonly CvdType[] = ['protan', 'deutan', 'tritan'];
const MAX_REPORTED = 10;
/** Validator band tolerance for hex quantization (see header (f)). */
const BAND_TOLERANCE = 0.05;

function randomPinFreeConfig(rand: () => number): SystemConfig {
  // Wide seed space on purpose: near-black to near-white lightness,
  // achromatic to beyond-sRGB chroma, full hue circle, full energy range.
  const l = 0.05 + rand() * 0.93;
  const c = rand() * 0.4;
  const h = rand() * 360;
  return {
    seed: `oklch(${l.toFixed(4)} ${c.toFixed(4)} ${h.toFixed(2)})`,
    harmony: HARMONIES[Math.floor(rand() * HARMONIES.length)] ?? 'analogous',
    neutralTemperature:
      TEMPERATURES[Math.floor(rand() * TEMPERATURES.length)] ?? 'cool',
    energy: 0.4 + rand() * 1.1,
  };
}

describe(`property: ${SEED_COUNT} deterministic random seeds`, () => {
  it(
    '(a)-(d),(f)-(i) segment monotonicity, zero gate fails, gamut truth, ' +
      'text bands, semantic CVD floor, adjacency/purest, gated contracts',
    () => {
      const rand = mulberry32(MASTER_SEED);
      const violations: string[] = [];
      const byCategory = new Map<string, number>();
      let violationCount = 0;
      const record = (category: string, msg: string): void => {
        violationCount++;
        byCategory.set(category, (byCategory.get(category) ?? 0) + 1);
        if (violations.length < MAX_REPORTED) violations.push(msg);
      };
      // Evidence trackers (streaming minima; no systems retained).
      let cvdMin = Infinity;
      let adjacentMin = Infinity;
      let purestMarginMin = Infinity;
      let bandExcursionMax = 0;
      let cross89 = 0;
      let cross1011 = 0;
      const started = Date.now();

      for (let i = 0; i < SEED_COUNT; i++) {
        const config = randomPinFreeConfig(rand);
        const where = `seed#${i} ${JSON.stringify(config)}`;
        const system = buildSystem(config);

        // (b) declared-pair contrast guarantee + (i) contract presence.
        const result = validateSystem(system);
        if (result.pairs.length === 0) record('gates', `${where}: validator returned no pairs`);
        if (result.gates.fail !== 0) {
          const failing = result.pairs
            .filter((p) => p.status === 'fail')
            .slice(0, 3)
            .map((p) => `${p.contractId}/${p.mode} ${p.metric.toFixed(3)}<${p.threshold}`)
            .join('; ');
          record('gates', `${where}: gates.fail=${result.gates.fail} (${failing})`);
        }
        let focusPairs = 0;
        let placeholderPairs = 0;
        let ownStep3Pairs = 0;
        let advisoryPairs = 0;
        for (const pair of result.pairs) {
          if (pair.status === 'fail') {
            record(
              'gates',
              `${where}: pair ${pair.contractId}/${pair.mode} fail ` +
                `${pair.metric.toFixed(3)} < ${pair.threshold}`,
            );
          }
          // (i) advisory is warning-only: below floor is 'warn', never 'fail'.
          if (pair.kind === 'advisory') {
            advisoryPairs++;
            if (pair.status === 'fail') {
              record('advisory', `${where}: advisory pair ${pair.contractId}/${pair.mode} failed`);
            }
          }
          const gated =
            pair.state === 'focus' || pair.state === 'placeholder'
            || /^([a-z]+)\.(11|12)$/.exec(pair.foreground)?.[1] !== undefined
              && pair.background === `${pair.foreground.split('.')[0]}.3`;
          if (pair.state === 'focus') focusPairs++;
          if (pair.state === 'placeholder') placeholderPairs++;
          if (/^([a-z]+)\.(11|12)$/.test(pair.foreground)
            && pair.background === `${pair.foreground.split('.')[0]}.3`) ownStep3Pairs++;
          if (gated && pair.status !== 'pass') {
            record(
              'contracts',
              `${where}: gated pair ${pair.contractId}/${pair.mode} status=${pair.status} ` +
                `${pair.metric.toFixed(3)} vs ${pair.threshold}`,
            );
          }
        }
        // 4 modes x (3 focus backgrounds, 2 placeholder, 8 families x
        // 2 own-step-3 text steps, 8 families x 2 advisory borders).
        if (focusPairs !== 12) record('contracts', `${where}: ${focusPairs} focus pairs, want 12`);
        if (placeholderPairs !== 8) {
          record('contracts', `${where}: ${placeholderPairs} placeholder pairs, want 8`);
        }
        if (ownStep3Pairs !== 64) {
          record('contracts', `${where}: ${ownStep3Pairs} own-step-3 pairs, want 64`);
        }
        if (advisoryPairs !== 64) {
          record('advisory', `${where}: ${advisoryPairs} advisory pairs, want 64`);
        }

        for (const mode of MODES) {
          const descending = mode.startsWith('light');

          // (g) semantic CVD floor on rendered solid hex.
          const simulated = SEMANTIC_FAMILIES.map((family) => {
            const hex = system.modes[mode][family][8]?.hex ?? '';
            return CVD_TYPES.map((type) => simulateCvd(hex, type));
          });
          for (let a = 0; a < SEMANTIC_FAMILIES.length; a++) {
            for (let b = a + 1; b < SEMANTIC_FAMILIES.length; b++) {
              for (let t = 0; t < CVD_TYPES.length; t++) {
                const sa = simulated[a]?.[t];
                const sb = simulated[b]?.[t];
                if (!sa || !sb) continue;
                const d = deltaEOK(sa, sb);
                if (d < cvdMin) cvdMin = d;
                if (d < 0.07) {
                  record(
                    'cvd',
                    `${where}: ${mode} semantic ${SEMANTIC_FAMILIES[a]}-` +
                      `${SEMANTIC_FAMILIES[b]} ${CVD_TYPES[t]} simulated ` +
                      `deltaEOK ${d.toFixed(4)} < 0.07`,
                  );
                }
              }
            }
          }

          for (const family of FAMILIES) {
            const steps = system.modes[mode][family];
            if (steps.length !== 12) {
              record('shape', `${where}: ${mode}/${family} has ${steps.length} steps, want 12`);
              continue;
            }
            // Rendered-hex OKLCH per step, computed once per ramp.
            const rendered = steps.map((s) => hexToOklch(s.hex));

            // (h) step 9 purest (authored chroma).
            const solid = steps[8];
            if (solid) {
              let maxOther = -Infinity;
              let maxStep = -1;
              for (let k = 0; k < steps.length; k++) {
                if (k === 8) continue;
                const c = steps[k]?.oklch.c ?? -Infinity;
                if (c > maxOther) { maxOther = c; maxStep = k + 1; }
              }
              const margin = solid.oklch.c - maxOther;
              if (margin < purestMarginMin) purestMarginMin = margin;
              if (margin < -1e-9) {
                record(
                  'purest',
                  `${where}: ${mode}/${family} step 9 chroma ${solid.oklch.c.toFixed(4)} ` +
                    `< step ${maxStep} chroma ${maxOther.toFixed(4)} (step 9 not purest)`,
                );
              }
            }

            // (f) text bands on own step 1, rendered hex.
            const bgHex = steps[0]?.hex ?? '';
            const ratios: number[] = [];
            for (const step of [11, 12] as const) {
              const band = step === 11
                ? TEXT_TARGET_BANDS[mode].step11
                : TEXT_TARGET_BANDS[mode].step12;
              const ratio = contrastRatio(steps[step - 1]?.hex ?? '', bgHex);
              ratios.push(ratio);
              const excursion = ratio < band[0] ? band[0] - ratio
                : ratio > band[1] ? ratio - band[1] : 0;
              if (excursion > bandExcursionMax) bandExcursionMax = excursion;
              if (ratio < band[0] - BAND_TOLERANCE || ratio > band[1] + BAND_TOLERANCE) {
                record(
                  'band',
                  `${where}: ${mode}/${family}-${step} ratio ${ratio.toFixed(3)} outside ` +
                    `band [${band[0]}, ${band[1]}] (+/-${BAND_TOLERANCE}) on own step 1`,
                );
              }
            }
            if ((ratios[1] ?? 0) <= (ratios[0] ?? 0)) {
              record(
                'band',
                `${where}: ${mode}/${family} text hierarchy inverted: ` +
                  `step11 ${ratios[0]?.toFixed(3)} >= step12 ${ratios[1]?.toFixed(3)}`,
              );
            }

            for (let k = 0; k < steps.length; k++) {
              const step = steps[k];
              if (!step) continue;
              if (k > 0) {
                const prev = steps[k - 1];
                if (prev) {
                  const d = step.oklch.l - prev.oklch.l;
                  const monotonic = descending ? d < 0 : d > 0;
                  // (a) segment monotonicity; k=8 is 8->9 and k=10 is
                  // 10->11, the role boundaries allowed to cross.
                  if (k === 8) { if (!monotonic) cross89++; }
                  else if (k === 10) { if (!monotonic) cross1011++; }
                  else if (!monotonic) {
                    record(
                      'monotonicity',
                      `${where}: ${mode}/${family} L not strictly ` +
                        `${descending ? 'descending' : 'ascending'} inside segment at step ` +
                        `${step.step}: ${prev.oklch.l} -> ${step.oklch.l}`,
                    );
                  }
                  // (h) adjacent separation on rendered hex, boundaries included.
                  const ra = rendered[k - 1];
                  const rb = rendered[k];
                  if (ra && rb) {
                    const de = deltaEOK(ra, rb);
                    if (de < adjacentMin) adjacentMin = de;
                    if (de < 0.02) {
                      record(
                        'adjacent',
                        `${where}: ${mode}/${family} adjacent ${k}->${k + 1} rendered ` +
                          `deltaEOK ${de.toFixed(4)} < 0.02 (${prev.hex} -> ${step.hex})`,
                      );
                    }
                  }
                }
              }
              // (c) gamut badge truth vs core's own checks + rendered hex.
              if (step.inSrgb !== inSrgb(step.oklch)) {
                record(
                  'gamut',
                  `${where}: ${mode}/${family}-${step.step} inSrgb badge ` +
                    `${step.inSrgb} != core ${inSrgb(step.oklch)} for ` +
                    JSON.stringify(step.oklch),
                );
              }
              if (step.inDisplayP3 !== inDisplayP3(step.oklch)) {
                record(
                  'gamut',
                  `${where}: ${mode}/${family}-${step.step} inDisplayP3 badge ` +
                    `${step.inDisplayP3} != core ${inDisplayP3(step.oklch)} for ` +
                    JSON.stringify(step.oklch),
                );
              }
              if (step.inSrgb && !step.inDisplayP3) {
                record(
                  'gamut',
                  `${where}: ${mode}/${family}-${step.step} in sRGB but badge ` +
                    'says outside Display-P3 (sRGB is a subset of P3)',
                );
              }
              if (step.inSrgb) {
                const renderedStep = rendered[k];
                const de = renderedStep ? deltaEOK(renderedStep, step.oklch) : Infinity;
                if (de > 0.02) {
                  record(
                    'gamut',
                    `${where}: ${mode}/${family}-${step.step} inSrgb but hex ` +
                      `${step.hex} round-trips deltaEOK ${de.toFixed(4)} > 0.02 ` +
                      `from authored ${JSON.stringify(step.oklch)}`,
                  );
                }
              }
              // Rendered hex is always the gamut-mapped authored color.
              if (step.hex.toUpperCase() !== oklchToHex(step.oklch).toUpperCase()) {
                record(
                  'gamut',
                  `${where}: ${mode}/${family}-${step.step} hex ${step.hex} != ` +
                    `gamut-mapped authored ${oklchToHex(step.oklch)}`,
                );
              }
            }
          }
        }

        // (d) seed hex -> OKLCH -> hex round-trip.
        const byte = (): string =>
          Math.floor(rand() * 256).toString(16).padStart(2, '0');
        const seedHex = `#${byte()}${byte()}${byte()}`;
        const roundTripped = oklchToHex(hexToOklch(seedHex));
        const de = deltaEOK(hexToOklch(roundTripped), hexToOklch(seedHex));
        if (de > 0.02) {
          record('roundtrip', `${where}: seed hex ${seedHex} round-trip deltaEOK ${de.toFixed(4)} > 0.02`);
        }
      }

      const elapsedMs = Date.now() - started;
      // Measured runtime and minima are part of the QA report; keep visible.
      console.info(
        `[property] ${SEED_COUNT} seeds, properties (a)-(d),(f)-(i): ${elapsedMs} ms, ` +
          `${violationCount} violation(s) ` +
          `${JSON.stringify(Object.fromEntries(byCategory))}; ` +
          `semantic CVD min deltaEOK ${cvdMin.toFixed(4)} (floor 0.07), ` +
          `adjacent min deltaEOK ${adjacentMin.toFixed(4)} (floor 0.02), ` +
          `step-9 purest margin min ${purestMarginMin.toFixed(4)}, ` +
          `text-band max excursion ${bandExcursionMax.toFixed(3)} ` +
          `(tolerance ${BAND_TOLERANCE}), boundary crossings 8->9: ${cross89}, ` +
          `10->11: ${cross1011} (allowed by design)`,
      );
      expect(
        violations,
        `${violationCount} property violation(s) over ${SEED_COUNT} seeds ` +
          `by category ${JSON.stringify(Object.fromEntries(byCategory))}; ` +
          `first ${violations.length}:\n` + violations.join('\n'),
      ).toEqual([]);
      expect(violationCount).toBe(0);
    },
    120_000,
  );

  it('(i) focus/placeholder/own-step-3 contracts are declared gated; advisory is not', () => {
    const contracts = defaultContracts();
    const byId = new Map(contracts.map((c) => [c.id, c]));

    // Focus: primary.8 ring on neutral app/subtle + own tint, non-text gate.
    for (const [suffix, threshold] of [['', 3], ['.hc', 4.5]] as const) {
      for (const bg of ['neutral.1', 'neutral.2', 'primary.3']) {
        const c = byId.get(`focus-on-${bg}${suffix}`);
        expect(c, `focus-on-${bg}${suffix}`).toMatchObject({
          foreground: 'primary.8', background: bg,
          kind: 'non-text', minContrast: threshold, state: 'focus',
        });
      }
      // Placeholder: neutral.11 on neutral.1 and on component surface
      // neutral.3, full text gate (placeholder is not WCAG-exempt).
      for (const bg of ['neutral.1', 'neutral.3']) {
        const c = byId.get(`placeholder-on-${bg}${suffix}`);
        expect(c, `placeholder-on-${bg}${suffix}`).toMatchObject({
          foreground: 'neutral.11', background: bg,
          kind: 'text', minContrast: suffix === '' ? 4.5 : 7, state: 'placeholder',
        });
      }
      // Own-step-3: every family's text steps gated on its own tint
      // surface (neutral.11's is the named placeholder contract above).
      for (const family of FAMILIES) {
        for (const step of [11, 12]) {
          const found = contracts.some(
            (c) => c.foreground === `${family}.${step}`
              && c.background === `${family}.3`
              && c.kind === 'text'
              && c.minContrast === (suffix === '' ? 4.5 : 7)
              && c.modes.length === 2,
          );
          expect(found, `${family}.${step} on own ${family}.3 (${suffix || 'normal'})`).toBe(true);
        }
        // Decorative borders: advisory kind only, never a gate kind.
        for (const step of [6, 7]) {
          const c = byId.get(`${family}.${step}-on-${family}.1${suffix}`);
          expect(c?.kind, `${family}.${step} advisory`).toBe('advisory');
        }
      }
    }
  });

  it('(i) advisory below its floor warns and never fails the gates', () => {
    // Pin decorative borders to (near) the background: advisory pairs
    // must warn, and gates.fail must stay 0 — step 8 is the gated border.
    const system = buildSystem({
      seed: '#3366FF',
      pins: { 'primary-6': '#FEFEFE', 'primary-7': '#FEFEFE' },
    });
    const result = validateSystem(system);
    const advisory = result.pairs.filter(
      (p) => p.kind === 'advisory' && p.foreground.startsWith('primary.'));
    expect(advisory.length).toBeGreaterThan(0);
    expect(advisory.some((p) => p.status === 'warn')).toBe(true);
    expect(advisory.every((p) => p.status !== 'fail')).toBe(true);
    expect(result.gates.fail).toBe(0);
  });

  it('(e) lock invariance and pin exactness on a sampled subset', () => {
    const rand = mulberry32(MASTER_SEED ^ 0x5eed);
    const violations: string[] = [];
    const SAMPLE_EVERY = 20;
    let sampled = 0;

    for (let i = 0; i < SEED_COUNT; i += SAMPLE_EVERY) {
      sampled++;
      const base = randomPinFreeConfig(rand);
      const current: SystemConfig = {
        ...base,
        gamut: 'display-p3',
        familySeeds: { secondary: '#7A4FD0' },
        pins: { 'primary-9': '#112233', 'neutral-12': '#0A0A0A' },
        locks: { seed: true, harmony: true, neutralTemperature: true, energy: true },
      };
      const { config, code } = randomConfig(`lock-sample-${i}`, current.locks, current);
      const where = `lock sample#${i} base=${JSON.stringify(base)}`;

      // Every locked field survives randomize, exactly.
      if (config.seed !== current.seed) violations.push(`${where}: locked seed changed`);
      if (config.harmony !== current.harmony) violations.push(`${where}: locked harmony changed`);
      if (config.neutralTemperature !== current.neutralTemperature) {
        violations.push(`${where}: locked neutralTemperature changed`);
      }
      if (config.energy !== current.energy) violations.push(`${where}: locked energy changed`);
      if (config.gamut !== current.gamut) violations.push(`${where}: gamut not preserved`);
      if (config.familySeeds?.secondary !== '#7A4FD0') {
        violations.push(`${where}: familySeeds not preserved`);
      }
      if (config.pins?.['primary-9'] !== '#112233' || config.pins?.['neutral-12'] !== '#0A0A0A') {
        violations.push(`${where}: pins not preserved: ${JSON.stringify(config.pins)}`);
      }

      // The reproduce code round-trips to the same config.
      const decoded = decodeConfig(code);
      if (decoded.seed !== config.seed || decoded.energy !== config.energy) {
        violations.push(`${where}: reproduce code does not round-trip`);
      }
      if (encodeConfig(decoded) !== code) {
        violations.push(`${where}: encode(decode(code)) !== code`);
      }

      // Pins render exactly, in every mode, never overridden by repair.
      const system = buildSystem(config);
      for (const mode of MODES) {
        const primary9 = system.modes[mode].primary[8];
        const neutral12 = system.modes[mode].neutral[11];
        if (primary9?.hex.toUpperCase() !== '#112233') {
          violations.push(`${where}: ${mode} primary-9 pin rendered ${primary9?.hex}, want #112233`);
        }
        if (neutral12?.hex.toUpperCase() !== '#0A0A0A') {
          violations.push(`${where}: ${mode} neutral-12 pin rendered ${neutral12?.hex}, want #0A0A0A`);
        }
        if (primary9 && deltaEOK(primary9.oklch, hexToOklch('#112233')) > 0.001) {
          violations.push(`${where}: ${mode} primary-9 pin OKLCH moved from pin color`);
        }
      }
    }

    console.info(`[property] lock/pin subset: ${sampled} sampled systems`);
    expect(violations, violations.join('\n')).toEqual([]);
  });

  it('randomConfig is deterministic for the same code and locks', () => {
    const current: SystemConfig = {
      seed: '#123456', harmony: 'triadic', neutralTemperature: 'warm', energy: 1.1,
    };
    const a = randomConfig('determinism-check', { seed: true, energy: true }, current);
    const b = randomConfig('determinism-check', { seed: true, energy: true }, current);
    expect(a).toEqual(b);
    expect(a.config.seed).toBe('#123456');
    expect(a.config.energy).toBe(1.1);
  });
});
