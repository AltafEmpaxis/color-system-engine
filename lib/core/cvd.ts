/**
 * Color-vision-deficiency simulation.
 *
 * Model: Machado, Oliveira & Fernandes (2009), "A Physiologically-based
 * Model for Simulation of Color Vision Deficiency", IEEE Transactions on
 * Visualization and Computer Graphics 15(6), DOI 10.1109/TVCG.2009.113.
 * Severity 1.0 matrices below are the published values from that paper,
 * applied to linear-light sRGB, implemented here in our own code with
 * citation (research-notes 3.1/3.3). Intermediate severities are not
 * approximated: only the published severity-1.0 endpoint is shipped.
 *
 * Honesty note: the paper itself restrains its tritan model (a shift
 * approximation that does not truly reach tritanopia), so tritan output
 * is approximate and must be labeled as such wherever it is shown.
 */
import {
  clamp01,
  linearSrgbToOklch,
  oklchToLinearSrgb,
  rgbToLinearSrgb,
  hexToRgb,
} from './convert.js';
import type { LinearRgb, Oklch, Rgb } from './types.js';

export type CvdType =
  | 'protan'
  | 'deutan'
  | 'tritan'
  | 'protanopia'
  | 'deuteranopia'
  | 'tritanopia';

type Mat3 = readonly [
  readonly [number, number, number],
  readonly [number, number, number],
  readonly [number, number, number],
];

// Machado et al. 2009, severity 1.0 (research-notes 3.1).
const MATRICES: Record<'protan' | 'deutan' | 'tritan', Mat3> = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

function canonical(type: CvdType): 'protan' | 'deutan' | 'tritan' {
  if (type === 'protanopia') return 'protan';
  if (type === 'deuteranopia') return 'deutan';
  if (type === 'tritanopia') return 'tritan';
  return type;
}

/**
 * Simulate how a color appears under the given deficiency at severity 1.0.
 * Input may be OKLCH, gamma sRGB, or a hex string; output is OKLCH of the
 * simulated color clamped to sRGB (the rendered simulation). Alpha kept.
 */
export function simulateCvd(
  color: Oklch | Rgb | string,
  type: CvdType,
): Oklch {
  let linear: LinearRgb;
  if (typeof color === 'string') linear = rgbToLinearSrgb(hexToRgb(color));
  else if ('l' in color) linear = oklchToLinearSrgb(color);
  else linear = rgbToLinearSrgb(color);

  const m = MATRICES[canonical(type)];
  const simulated: LinearRgb = {
    r: clamp01(m[0][0] * linear.r + m[0][1] * linear.g + m[0][2] * linear.b),
    g: clamp01(m[1][0] * linear.r + m[1][1] * linear.g + m[1][2] * linear.b),
    b: clamp01(m[2][0] * linear.r + m[2][1] * linear.g + m[2][2] * linear.b),
  };
  const out = linearSrgbToOklch(simulated);
  return linear.alpha === undefined ? out : { ...out, alpha: linear.alpha };
}
