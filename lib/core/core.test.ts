import { describe, expect, it } from 'vitest';
import {
  bestOnColor,
  compositeOver,
  contrastRatio,
  deltaEOK,
  displayP3ToOklch,
  findCusp,
  formatCssColorWithFallback,
  formatHex,
  formatOklch,
  gamutMapDisplayP3,
  gamutMapSrgb,
  gammaToLinearChannel,
  hashSeed,
  hexToOklab,
  hexToOklch,
  hexToRgb,
  inDisplayP3,
  interpolateOklch,
  inSrgb,
  labToOklch,
  linearToGammaChannel,
  lchToOklch,
  maxChroma,
  mulberry32,
  oklabToOklch,
  oklchToDisplayP3,
  oklchToHex,
  oklchToLab,
  oklchToLch,
  oklchToOklab,
  oklchToRgb,
  parseColor,
  relativeLuminance,
  rgbToHex,
  simulateCvd,
  xyzToOklch,
  oklchToXyz,
} from './index.js';

// Golden vectors from docs/research-notes.md 1.9 (computed from the CSS
// Color 4 matrices, cross-checked against published conversions).
describe('golden vectors: hex -> oklch', () => {
  it('#FF0000', () => {
    const c = hexToOklch('#FF0000');
    expect(c.l).toBeCloseTo(0.627955, 5);
    expect(c.c).toBeCloseTo(0.257683, 5);
    expect(c.h).toBeCloseTo(29.2339, 3);
    const lab = hexToOklab('#FF0000');
    expect(lab.a).toBeCloseTo(0.224863, 5);
    expect(lab.b).toBeCloseTo(0.125846, 5);
  });
  it('#00FF00 and #0000FF', () => {
    const g = hexToOklch('#00FF00');
    expect(g.l).toBeCloseTo(0.86644, 4);
    expect(g.c).toBeCloseTo(0.294827, 5);
    expect(g.h).toBeCloseTo(142.4953, 3);
    const b = hexToOklch('#0000FF');
    expect(b.l).toBeCloseTo(0.452014, 5);
    expect(b.c).toBeCloseTo(0.313214, 5);
    expect(b.h).toBeCloseTo(264.052, 3);
  });
  it('#FF7F50 coral', () => {
    const c = hexToOklch('#FF7F50');
    expect(c.l).toBeCloseTo(0.735113, 5);
    expect(c.c).toBeCloseTo(0.167994, 5);
    expect(c.h).toBeCloseTo(40.2467, 3);
  });
  it('achromatic: white/black/grey have c~0 and powerless hue null', () => {
    for (const hex of ['#FFFFFF', '#000000', '#808080']) {
      const c = hexToOklch(hex);
      expect(c.c).toBeLessThan(1e-6);
      expect(c.h).toBeNull();
    }
    expect(hexToOklch('#FFFFFF').l).toBeCloseTo(1, 6);
    expect(hexToOklch('#000000').l).toBe(0);
    expect(hexToOklch('#808080').l).toBeCloseTo(0.599871, 5);
  });
  it('red in Lab D50 and Display-P3 (approx vectors)', () => {
    const lab = oklchToLab(hexToOklch('#FF0000'));
    expect(lab.l).toBeCloseTo(54.29, 1);
    expect(lab.a).toBeCloseTo(80.8, 1);
    expect(lab.b).toBeCloseTo(69.89, 1);
    const p3 = oklchToDisplayP3(hexToOklch('#FF0000'));
    expect(p3.r).toBeCloseTo(0.9175, 3);
    expect(p3.g).toBeCloseTo(0.2003, 3);
    expect(p3.b).toBeCloseTo(0.1386, 3);
  });
});

describe('round-trips', () => {
  const samples = ['#FF0000', '#00FF00', '#0000FF', '#3A7BD5', '#F5C518', '#123456', '#ABCDEF', '#767676'];
  it('hex -> oklch -> hex is exact for in-gamut colors', () => {
    for (const hex of samples) expect(oklchToHex(hexToOklch(hex))).toBe(hex);
  });
  it('oklch <-> oklab, xyz, lab, lch, display-p3 keep deltaEOK tiny', () => {
    for (const hex of samples) {
      const c = hexToOklch(hex);
      expect(deltaEOK(c, oklabToOklch(oklchToOklab(c)))).toBeLessThan(1e-9);
      expect(deltaEOK(c, xyzToOklch(oklchToXyz(c)))).toBeLessThan(1e-6);
      // Bradford spec matrices round-trip inexactly at ~1e-4 in XYZ
      // (research-notes 1.5); deltaEOK stays far below the 0.02 JND.
      expect(deltaEOK(c, labToOklch(oklchToLab(c)))).toBeLessThan(0.001);
      expect(deltaEOK(c, lchToOklch(oklchToLch(c)))).toBeLessThan(0.001);
      expect(deltaEOK(c, displayP3ToOklch(oklchToDisplayP3(c)))).toBeLessThan(1e-6);
    }
  });
  it('sign-preserving gamma survives out-of-gamut negatives', () => {
    expect(linearToGammaChannel(-0.1)).toBeLessThan(0);
    expect(gammaToLinearChannel(-0.2)).toBeLessThan(0);
    expect(gammaToLinearChannel(linearToGammaChannel(-0.1))).toBeCloseTo(-0.1, 10);
    expect(linearToGammaChannel(gammaToLinearChannel(0.5))).toBeCloseTo(0.5, 10);
  });
});

describe('gamut mapping (CSS Color 4)', () => {
  it('oklch(0.70 0.40 150) maps to #00C248, not clip-only #00D600', () => {
    const c = { l: 0.7, c: 0.4, h: 150 };
    expect(inSrgb(c)).toBe(false);
    expect(oklchToHex(c)).toBe('#00C248');
    const mapped = gamutMapSrgb(c);
    expect(inSrgb(mapped)).toBe(true);
    // JND/clip acceptance shifts L/H slightly by design (notes 1.8).
    expect(Math.abs(mapped.l - 0.7)).toBeLessThan(0.02);
    expect(Math.abs(mapped.h! - 150)).toBeLessThan(5);
    expect(mapped.c).toBeLessThan(0.4);
  });
  it('in-gamut colors pass through unchanged; L extremes collapse', () => {
    const red = hexToOklch('#FF0000');
    expect(inSrgb(red)).toBe(true);
    expect(deltaEOK(red, gamutMapSrgb(red))).toBeLessThan(1e-6);
    expect(oklchToHex({ l: 1.2, c: 0.3, h: 20 })).toBe('#FFFFFF');
    expect(oklchToHex({ l: -0.1, c: 0.3, h: 20 })).toBe('#000000');
  });
  it('Display-P3 red is P3-only; P3 mapping keeps it', () => {
    const p3Red = displayP3ToOklch({ r: 1, g: 0, b: 0 });
    expect(inDisplayP3(p3Red)).toBe(true);
    expect(inSrgb(p3Red)).toBe(false);
    expect(deltaEOK(p3Red, gamutMapDisplayP3(p3Red))).toBeLessThan(1e-6);
    // Mapping that same color to sRGB must move it (chroma loss).
    expect(gamutMapSrgb(p3Red).c).toBeLessThan(p3Red.c);
  });
  it('maxChroma sits on the true boundary', () => {
    const mc = maxChroma(0.7, 150);
    expect(mc).toBeGreaterThan(0.15);
    expect(mc).toBeLessThan(0.4);
    expect(inSrgb({ l: 0.7, c: mc, h: 150 })).toBe(true);
    expect(inSrgb({ l: 0.7, c: mc + 0.01, h: 150 })).toBe(false);
    expect(maxChroma(0, 150)).toBe(0);
    expect(maxChroma(1, 150)).toBe(0);
    expect(maxChroma(0.7, 150, 'display-p3')).toBeGreaterThan(mc);
  });
  it('yellow cusp is lighter than blue cusp (hue-aware ramps)', () => {
    const cuspL = (h: number): number => {
      let bestL = 0;
      let bestC = -1;
      for (let l = 0.05; l < 0.99; l += 0.01) {
        const c = maxChroma(l, h);
        if (c > bestC) {
          bestC = c;
          bestL = l;
        }
      }
      return bestL;
    };
    expect(cuspL(100)).toBeGreaterThan(0.8); // yellow peaks light
    expect(cuspL(264)).toBeLessThan(0.6); // blue peaks dark
    expect(cuspL(100)).toBeGreaterThan(cuspL(264));
  });
});

describe('WCAG 2.2 contrast', () => {
  it('#767676 on white passes AA normal, #777777 fails (no rounding)', () => {
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.542, 2);
    expect(contrastRatio('#767676', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.478, 2);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeLessThan(4.5);
  });
  it('black/white is 21, same color is 1, order-independent', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 10);
    expect(contrastRatio('#3A7BD5', '#3A7BD5')).toBeCloseTo(1, 10);
    expect(contrastRatio('#FFFFFF', '#767676')).toBe(contrastRatio('#767676', '#FFFFFF'));
    expect(relativeLuminance('#FFFFFF')).toBeCloseTo(1, 10);
    expect(relativeLuminance('#000000')).toBe(0);
  });
  it('bestOnColor picks by measured ratio', () => {
    expect(bestOnColor('#FFFFFF')).toBe('#000000');
    expect(bestOnColor('#000000')).toBe('#FFFFFF');
    expect(bestOnColor('#FFFF00')).toBe('#000000');
    expect(bestOnColor(hexToOklch('#0000FF'))).toBe('#FFFFFF');
  });
  it('compositeOver: 50% black on white is mid grey; opaque/transparent edges', () => {
    const mid = compositeOver({ r: 0, g: 0, b: 0, alpha: 0.5 }, '#FFFFFF');
    expect(mid.r).toBeCloseTo(0.5, 10);
    expect(rgbToHex(mid)).toBe('#808080');
    expect(compositeOver('#FF0000', '#FFFFFF')).toEqual({ r: 1, g: 0, b: 0 });
    expect(compositeOver({ r: 1, g: 0, b: 0, alpha: 0 }, '#FFFFFF')).toEqual({
      r: 1,
      g: 1,
      b: 1,
    });
  });
});

describe('deltaEOK', () => {
  it('identity is 0, black-white is 1', () => {
    const c = hexToOklch('#3A7BD5');
    expect(deltaEOK(c, c)).toBe(0);
    expect(deltaEOK(hexToOklch('#000000'), hexToOklch('#FFFFFF'))).toBeCloseTo(1, 6);
  });
});

describe('CVD simulation (Machado 2009, severity 1.0)', () => {
  it('red/green confusion: simulated distance shrinks for protan and deutan', () => {
    const original = deltaEOK(hexToOklch('#FF0000'), hexToOklch('#00FF00'));
    for (const type of ['protan', 'deutan'] as const) {
      const simulated = deltaEOK(simulateCvd('#FF0000', type), simulateCvd('#00FF00', type));
      expect(simulated).toBeLessThan(original);
    }
    // Deuteranopia confuses red/green more strongly than protanopia here.
    const deutan = deltaEOK(simulateCvd('#FF0000', 'deutan'), simulateCvd('#00FF00', 'deutan'));
    const protan = deltaEOK(simulateCvd('#FF0000', 'protan'), simulateCvd('#00FF00', 'protan'));
    expect(deutan).toBeLessThan(protan);
  });
  it('blue/yellow confusion direction under tritan (approximate model)', () => {
    const original = deltaEOK(hexToOklch('#0000FF'), hexToOklch('#FFFF00'));
    const simulated = deltaEOK(simulateCvd('#0000FF', 'tritan'), simulateCvd('#FFFF00', 'tritan'));
    expect(simulated).toBeLessThan(original);
  });
  it('achromatic grey is (nearly) unchanged; alpha is kept', () => {
    const grey = simulateCvd('#808080', 'protan');
    expect(grey.c).toBeLessThan(0.001);
    expect(grey.l).toBeCloseTo(hexToOklch('#808080').l, 3);
    expect(simulateCvd({ ...hexToOklch('#FF0000'), alpha: 0.5 }, 'deutan').alpha).toBe(0.5);
  });
});

describe('parse / format', () => {
  it('parses hex forms', () => {
    expect(parseColor('#f00')).toEqual(hexToOklch('#FF0000'));
    expect(parseColor('#FF0000')).toEqual(hexToOklch('#FF0000'));
    expect(parseColor('#FF000080')?.alpha).toBeCloseTo(128 / 255, 10);
    expect(hexToRgb('#0f08').alpha).toBeCloseTo(0x88 / 255, 10);
  });
  it('parses oklch() with numbers, percentages, hue units, alpha', () => {
    const c = parseColor('oklch(0.628 0.2577 29.23)');
    expect(c?.l).toBeCloseTo(0.628, 10);
    expect(parseColor('oklch(62.8% 0.2577 29.23deg)')?.l).toBeCloseTo(0.628, 10);
    expect(parseColor('oklch(0.628 64.425% 29.23)')?.c).toBeCloseTo(0.2577, 6);
    expect(parseColor('oklch(0.628 0.2577 0.0812turn)')?.h).toBeCloseTo(29.23, 1);
    expect(parseColor('oklch(0.628 0.2577 29.23 / 50%)')?.alpha).toBe(0.5);
    expect(parseColor('oklch(0.5 0 none)')?.h).toBeNull();
  });
  it('parses rgb() space and comma syntax', () => {
    expect(parseColor('rgb(255 0 0)')).toEqual(hexToOklch('#FF0000'));
    expect(parseColor('rgb(255, 0, 0)')).toEqual(hexToOklch('#FF0000'));
    expect(parseColor('rgba(255, 0, 0, 0.5)')?.alpha).toBe(0.5);
    expect(parseColor('rgb(100% 0% 0% / 0.5)')?.alpha).toBe(0.5);
  });
  it('rejects invalid input with null; hexToRgb throws', () => {
    expect(parseColor('not-a-color')).toBeNull();
    expect(parseColor('#12')).toBeNull();
    expect(parseColor('oklch(1 2)')).toBeNull();
    expect(() => hexToRgb('#xyz')).toThrow();
  });
  it('formats oklch and hex, round-tripping through parse', () => {
    const red = hexToOklch('#FF0000');
    expect(formatOklch(red)).toBe('oklch(0.628 0.2577 29.2339)');
    expect(deltaEOK(red, parseColor(formatOklch(red))!)).toBeLessThan(0.001);
    expect(formatHex(red)).toBe('#FF0000');
    expect(formatHex({ r: 1, g: 0, b: 0 })).toBe('#FF0000');
    expect(oklchToRgb({ ...red, alpha: 0.5 }).alpha).toBe(0.5);
    expect(oklchToHex({ ...red, alpha: 0.5 })).toBe('#FF000080');
  });
});

describe('determinism', () => {
  it('mulberry32 is deterministic, in [0,1), seed-sensitive', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = [a(), a(), a(), a(), a()];
    expect(seqA).toEqual([b(), b(), b(), b(), b()]);
    expect(seqA[0]).toBeCloseTo(0.6011037519, 9);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
    expect(mulberry32(43)()).not.toBe(seqA[0]);
    const many = mulberry32(hashSeed('altaf'));
    for (let i = 0; i < 1000; i++) {
      const v = many();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it('hashSeed is deterministic and input-sensitive', () => {
    expect(hashSeed('altaf')).toBe(hashSeed('altaf'));
    expect(hashSeed('altaf')).not.toBe(hashSeed('altaf2'));
    expect(hashSeed('')).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(hashSeed('seed-code'))).toBe(true);
  });
});

// Regression guards for research report fixes #1 (non-monotonic chroma ray)
// and #7 (powerless hue / parser clamp / hex fallback). These fail on the
// pre-fix engine: maxChroma(0.452014, 264.052) returned 0.265592 while pure
// blue chroma 0.313214 is in gamut; achromatic hue was 0 / noise (336deg).
describe('maxChroma / findCusp: non-monotonic ray (report fix #1)', () => {
  it('blue: maxChroma reaches pure blue chroma, not the first ray exit', () => {
    const blue = hexToOklch('#0000FF'); // l 0.452014, c 0.313214, h 264.052
    expect(inSrgb(blue)).toBe(true);
    const mc = maxChroma(blue.l, blue.h!);
    expect(mc).toBeGreaterThanOrEqual(blue.c);
    expect(mc).toBeCloseTo(0.313214, 3);
    expect(inSrgb({ l: blue.l, c: mc, h: blue.h })).toBe(true);
    expect(inSrgb({ l: blue.l, c: mc + 0.005, h: blue.h })).toBe(false);
    // Razor edge, documented: at the report's rounded coordinates
    // (0.452014, 264.052) the ray misses the blue corner by ~2e-5deg and
    // the re-entry island vanishes (r = -1.7e-6 at c 0.313214, just past
    // GAMUT_EPS), so 0.265592 is correct FOR THAT RAY. The bug was that
    // binary search could never find the island where it does exist.
    expect(maxChroma(0.452014, 264.052)).toBeCloseTo(0.265592, 5);
    expect(maxChroma(0.436, 264.052)).toBeGreaterThan(0.3); // island ray
  });
  it('golden maxChroma values (report section 5/11)', () => {
    const blue = hexToOklch('#0000FF');
    expect(maxChroma(0.7, 150)).toBeCloseTo(0.192778, 5);
    const red = hexToOklch('#FF0000');
    expect(maxChroma(red.l, red.h!)).toBeGreaterThanOrEqual(red.c);
    expect(maxChroma(red.l, red.h!)).toBeCloseTo(0.257683, 3);
    // Display-P3 is wider, and its blue ray is non-monotonic too.
    expect(maxChroma(0.7, 150, 'display-p3')).toBeGreaterThan(maxChroma(0.7, 150));
    expect(maxChroma(blue.l, blue.h!, 'display-p3')).toBeGreaterThan(0.313);
  });
  it('maxChroma is the outermost boundary across hues/lightness (sampled)', () => {
    for (const gamut of ['srgb', 'display-p3'] as const) {
      for (let h = 0; h < 360; h += 15) {
        for (const l of [0.25, 0.45, 0.65, 0.85]) {
          const mc = maxChroma(l, h, gamut);
          const inside = gamut === 'srgb' ? inSrgb : inDisplayP3;
          expect(inside({ l, c: mc, h })).toBe(true);
          // No in-gamut chroma exists beyond mc (coarse probe past it).
          for (let c = mc + 0.01; c <= 0.45; c += 0.01) {
            expect(inside({ l, c, h })).toBe(false);
          }
        }
      }
    }
  });
  it('findCusp golden vectors: blue dark, yellow light, red mid (sRGB + P3)', () => {
    const blue = findCusp(hexToOklch('#0000FF').h!);
    expect(blue.l).toBeCloseTo(0.452, 2);
    expect(blue.c).toBeCloseTo(0.313214, 3);
    // Rounded hue 264.052: cusp is the corner ridge at l~0.438/c~0.303,
    // not the old binary-search scan's l 0.490/c 0.287658.
    const roundedBlue = findCusp(264.052);
    expect(roundedBlue.c).toBeGreaterThan(0.3);
    expect(roundedBlue.l).toBeLessThan(0.46);
    const yellow = findCusp(109.769);
    expect(yellow.l).toBeCloseTo(0.968, 2);
    expect(yellow.c).toBeCloseTo(0.211, 2);
    const red = findCusp(29.234);
    expect(red.l).toBeCloseTo(0.628, 2);
    expect(red.c).toBeCloseTo(0.257683, 3);
    // Gamut-aware: P3 cusp chroma exceeds sRGB at the same hue.
    expect(findCusp(29.234, 'display-p3').c).toBeGreaterThan(red.c + 0.02);
    expect(findCusp(blue.h!, 'display-p3').c).toBeGreaterThanOrEqual(blue.c);
    expect(() => findCusp(Number.NaN)).toThrow(/finite/i);
  });
});

describe('powerless hue (report fix #7)', () => {
  it('achromatic colors have hue null, never 0 or noise', () => {
    for (const hex of ['#FFFFFF', '#000000', '#808080']) {
      expect(hexToOklch(hex).h).toBeNull();
    }
    // CVD of white/grey used to report noise hues 336deg / 313deg.
    expect(simulateCvd('#FFFFFF', 'deutan').h).toBeNull();
    expect(simulateCvd('#808080', 'deutan').h).toBeNull();
    expect(parseColor('oklch(0.5 0 none)')?.h).toBeNull();
    expect(parseColor('oklch(0.5 0 250)')?.h).toBeNull(); // c=0: hue powerless
    expect(formatOklch(hexToOklch('#808080'))).toContain('none');
    expect(parseColor(formatOklch(hexToOklch('#808080')))?.h).toBeNull();
  });
  it('interpolation inherits the chromatic hue, never pulls to red (0deg)', () => {
    const grey = hexToOklch('#808080');
    const blue = hexToOklch('#0000FF');
    const mid = interpolateOklch(grey, blue, 0.5);
    expect(mid.h).toBeCloseTo(blue.h!, 6);
    expect(interpolateOklch(blue, grey, 0.5).h).toBeCloseTo(blue.h!, 6);
    expect(interpolateOklch(grey, hexToOklch('#FFFFFF'), 0.5).h).toBeNull();
    // Shorter arc: 350 -> 10 passes through 0, not 180.
    const wrap = interpolateOklch({ l: 0.5, c: 0.1, h: 350 }, { l: 0.5, c: 0.1, h: 10 }, 0.5);
    expect(Math.min(wrap.h!, 360 - wrap.h!)).toBeCloseTo(0, 6);
    expect(interpolateOklch(grey, blue, 0)).toEqual(grey);
    expect(interpolateOklch(grey, blue, 1).h).toBeCloseTo(blue.h!, 6);
  });
  it('color() channels are not silently clamped (wide-gamut data kept)', () => {
    const wide = parseColor('color(srgb 2 0 0)');
    expect(wide).not.toEqual(hexToOklch('#FF0000'));
    expect(wide!.c).toBeGreaterThan(hexToOklch('#FF0000').c);
    const p3Wide = parseColor('color(display-p3 1.2 0 0)');
    expect(p3Wide!.c).toBeGreaterThan(displayP3ToOklch({ r: 1, g: 0, b: 0 }).c);
    expect(parseColor('color(srgb -0.5 0 0)')).not.toEqual(hexToOklch('#000000'));
  });
  it('CSS hex fallback comes first, OKLCH second (report 14.2)', () => {
    expect(formatCssColorWithFallback(hexToOklch('#FF0000'))).toEqual([
      '#FF0000',
      'oklch(0.628 0.2577 29.2339)',
    ]);
    // Out-of-gamut: hex is the gamut-mapped sRGB rendering, not a clip.
    const [hex, oklch] = formatCssColorWithFallback({ l: 0.7, c: 0.4, h: 150 });
    expect(hex).toBe('#00C248');
    expect(oklch).toBe('oklch(0.7 0.4 150)');
  });
});
