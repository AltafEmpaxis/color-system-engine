/**
 * Deterministic seeded randomness for reproducible palettes and tests.
 */

/**
 * mulberry32 PRNG (Tommy Ettinger, 2017; JS form by bryc, public domain /
 * CC0 — research-notes 6). 32-bit state, period 2^32, output in [0, 1).
 * Not cryptographic; never use for secrets or tokens.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Hash a string seed (e.g. a reproduce code) to a uint32 for mulberry32.
 * FNV-1a 32-bit over UTF-16 code units: deterministic across runs and
 * platforms, no dependence on locale or object ordering.
 */
export function hashSeed(input: string): number {
  let hash = 0x811c9dc5; // FNV offset basis
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193); // FNV prime
  }
  return hash >>> 0;
}
