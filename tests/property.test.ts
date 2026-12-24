/**
 * Property tests (QA, Quinn): 1,000 deterministic random seeds per run
 * (BLUEPRINT phase 1 / section 7; 10,000 nightly via CSE_PROPERTY_SEEDS).
 *
 * Seed stream: mulberry32 from @cse/core with a fixed master seed, so a
 * failure reproduces exactly. Every violation records the iteration index
 * and the full config; assertions are NOT weakened to make a run pass —
 * a violation here is a defect report with evidence.
 *
 * Properties, per generated system (pin-free configs only, because a pin
 * is allowed to break monotonicity/contrast by design and the validator
 * is what reports that):
 *  (a) OKLCH L strictly monotonic per family per mode: light and
 *      light-high-contrast descending, dark and dark-high-contrast
 *      ascending.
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
 */
import { describe, expect, it } from 'vitest';
import {
  deltaEOK,
  hexToOklch,
  inDisplayP3,
  inSrgb,
  mulberry32,
  oklchToHex,
} from '@cse/core';
import {
  buildSystem,
  decodeConfig,
  encodeConfig,
  FAMILIES,
  MODES,
  randomConfig,
} from '@cse/solver';
import type { Harmony, NeutralTemperature, SystemConfig } from '@cse/solver';
import { validateSystem } from '@cse/validator';

/** 1,000 per PR; nightly sets CSE_PROPERTY_SEEDS=10000 (CONTRIBUTING.md). */
const SEED_COUNT = Number(process.env.CSE_PROPERTY_SEEDS ?? '1000');
const MASTER_SEED = 0xc0ffee;
const HARMONIES: readonly Harmony[] = [
  'analogous', 'complementary', 'split', 'triadic', 'tetradic', 'mono',
];
const TEMPERATURES: readonly NeutralTemperature[] = ['cool', 'warm', 'brand'];
const MAX_REPORTED = 10;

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
    '(a)-(d) monotonic L, zero gate fails, truthful gamut badges, seed round-trip',
    () => {
      const rand = mulberry32(MASTER_SEED);
      const violations: string[] = [];
      let violationCount = 0;
      const record = (msg: string): void => {
        violationCount++;
        if (violations.length < MAX_REPORTED) violations.push(msg);
      };
      const started = Date.now();

      for (let i = 0; i < SEED_COUNT; i++) {
        const config = randomPinFreeConfig(rand);
        const where = `seed#${i} ${JSON.stringify(config)}`;
        const system = buildSystem(config);

        // (b) declared-pair contrast guarantee.
        const result = validateSystem(system);
        if (result.pairs.length === 0) record(`${where}: validator returned no pairs`);
        if (result.gates.fail !== 0) {
          const failing = result.pairs
            .filter((p) => p.status === 'fail')
            .slice(0, 3)
            .map((p) => `${p.contractId}/${p.mode} ${p.metric.toFixed(3)}<${p.threshold}`)
            .join('; ');
          record(`${where}: gates.fail=${result.gates.fail} (${failing})`);
        }
        for (const pair of result.pairs) {
          if (pair.status === 'fail') {
            record(
              `${where}: pair ${pair.contractId}/${pair.mode} fail ` +
                `${pair.metric.toFixed(3)} < ${pair.threshold}`,
            );
            break; // one pair example per system is enough evidence
          }
        }

        for (const mode of MODES) {
          const descending = mode.startsWith('light');
          for (const family of FAMILIES) {
            const steps = system.modes[mode][family];
            if (steps.length !== 12) {
              record(`${where}: ${mode}/${family} has ${steps.length} steps, want 12`);
              continue;
            }
            for (let k = 0; k < steps.length; k++) {
              const step = steps[k];
              if (!step) continue;
              // (a) strict L monotonicity (pin-free configs only).
              if (k > 0) {
                const prev = steps[k - 1];
                if (prev) {
                  const d = step.oklch.l - prev.oklch.l;
                  if (descending ? d >= 0 : d <= 0) {
                    record(
                      `${where}: ${mode}/${family} L not strictly ` +
                        `${descending ? 'descending' : 'ascending'} at step ` +
                        `${step.step}: ${prev.oklch.l} -> ${step.oklch.l}`,
                    );
                  }
                }
              }
              // (c) gamut badge truth vs core's own checks + rendered hex.
              if (step.inSrgb !== inSrgb(step.oklch)) {
                record(
                  `${where}: ${mode}/${family}-${step.step} inSrgb badge ` +
                    `${step.inSrgb} != core ${inSrgb(step.oklch)} for ` +
                    JSON.stringify(step.oklch),
                );
              }
              if (step.inDisplayP3 !== inDisplayP3(step.oklch)) {
                record(
                  `${where}: ${mode}/${family}-${step.step} inDisplayP3 badge ` +
                    `${step.inDisplayP3} != core ${inDisplayP3(step.oklch)} for ` +
                    JSON.stringify(step.oklch),
                );
              }
              if (step.inSrgb && !step.inDisplayP3) {
                record(
                  `${where}: ${mode}/${family}-${step.step} in sRGB but badge ` +
                    'says outside Display-P3 (sRGB is a subset of P3)',
                );
              }
              if (step.inSrgb) {
                const de = deltaEOK(hexToOklch(step.hex), step.oklch);
                if (de > 0.02) {
                  record(
                    `${where}: ${mode}/${family}-${step.step} inSrgb but hex ` +
                      `${step.hex} round-trips deltaEOK ${de.toFixed(4)} > 0.02 ` +
                      `from authored ${JSON.stringify(step.oklch)}`,
                  );
                }
              }
              // Rendered hex is always the gamut-mapped authored color.
              if (step.hex.toUpperCase() !== oklchToHex(step.oklch).toUpperCase()) {
                record(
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
          record(`${where}: seed hex ${seedHex} round-trip deltaEOK ${de.toFixed(4)} > 0.02`);
        }
      }

      const elapsedMs = Date.now() - started;
      // Measured runtime is part of the QA report; keep it visible.
      console.info(
        `[property] ${SEED_COUNT} seeds, properties (a)-(d): ${elapsedMs} ms, ` +
          `${violationCount} violation(s)`,
      );
      expect(
        violations,
        `${violationCount} property violation(s) over ${SEED_COUNT} seeds; first ${violations.length}:\n` +
          violations.join('\n'),
      ).toEqual([]);
      expect(violationCount).toBe(0);
    },
    120_000,
  );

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
