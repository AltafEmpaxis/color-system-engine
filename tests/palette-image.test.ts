/**
 * Palette image export (studio): the pure model behind the PNG.
 * Canvas rasterisation is browser/OS work and is proven by rendering
 * the real download; everything numeric is proven here.
 */
import { describe, expect, it } from 'vitest';
import { contrastRatio } from 'color-system-engine/core';
import { buildSystem, FAMILIES, MODES } from 'color-system-engine/solver';
import { validateSystem } from 'color-system-engine/validator';
import {
  STEP_LABEL_MAPPING, buildPaletteImageModel, formatContrast,
  paletteImageFilename,
} from '../src/palette-image.js';

const system = buildSystem({ seed: '#2563eb' });
const validation = validateSystem(system);
const health = {
  pass: validation.pairs.filter((p) => p.status === 'pass').length,
  warn: validation.pairs.filter((p) => p.status === 'warn').length,
  fail: validation.pairs.filter((p) => p.status === 'fail').length,
  pairs: validation.pairs.length,
};

describe('palette image model', () => {
  it('is exactly 2400x1600 with 8 families x 12 steps = 96 cells', () => {
    const model = buildPaletteImageModel(system, 'light', health);
    expect(model.width).toBe(2400);
    expect(model.height).toBe(1600);
    expect(model.families).toEqual(FAMILIES);
    expect(model.cells).toHaveLength(96);
    for (const family of FAMILIES) {
      const steps = model.cells.filter((c) => c.family === family)
        .map((c) => c.step);
      expect(steps).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    }
  });

  it('geometry is exact: cells inside the canvas, no overlaps', () => {
    const model = buildPaletteImageModel(system, 'light', health);
    for (const cell of model.cells) {
      expect(cell.width).toBe(277);
      expect(cell.height).toBe(93);
      expect(cell.x).toBeGreaterThanOrEqual(64);
      expect(cell.y).toBeGreaterThanOrEqual(284);
      expect(cell.x + cell.width).toBeLessThanOrEqual(2400 - 64);
      expect(cell.y + cell.height).toBeLessThanOrEqual(1600 - 64);
    }
    const keys = new Set(model.cells.map((c) => `${c.x},${c.y}`));
    expect(keys.size).toBe(96);
    // Last column/row land exactly on the margin box.
    const last = model.cells[model.cells.length - 1]!;
    expect(last.x + last.width).toBe(2336);
    expect(last.y + last.height).toBe(1466);
  });

  it('real token name first, 50..1000 is only the mapped label', () => {
    expect(STEP_LABEL_MAPPING).toEqual(
      [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950, 1000]);
    const model = buildPaletteImageModel(system, 'light', health);
    const solid = model.cells.find((c) => c.name === 'primary-9')!;
    expect(solid.mappedLabel).toBe(800);
    expect(solid.role).toBe('solid');
    expect(solid.hex).toMatch(/^#[0-9A-F]{6}$/);
    expect(solid.hex).toBe(system.modes.light.primary[8]!.hex.toUpperCase());
  });

  it('text colour is the higher-contrast of black/white, ratio exact', () => {
    const model = buildPaletteImageModel(system, 'dark', health);
    for (const cell of model.cells) {
      const onBlack = contrastRatio('#000000', cell.hex);
      const onWhite = contrastRatio('#FFFFFF', cell.hex);
      expect(cell.textHex).toBe(onBlack >= onWhite ? '#000000' : '#FFFFFF');
      expect(cell.contrast).toBeCloseTo(Math.max(onBlack, onWhite), 10);
      // Printed ratio never exceeds the exact ratio (no rounding up).
      expect(Number(cell.contrastText)).toBeLessThanOrEqual(cell.contrast);
      expect(cell.contrast - Number(cell.contrastText)).toBeLessThan(0.01);
    }
  });

  it('formatContrast truncates: 4.499 prints 4.49, never 4.50', () => {
    expect(formatContrast(4.499)).toBe('4.49');
    expect(formatContrast(4.5)).toBe('4.50');
    expect(formatContrast(21)).toBe('21.00');
    expect(formatContrast(1)).toBe('1.00');
  });

  it('every mode builds, header carries seed/mode/health truth', () => {
    for (const mode of MODES) {
      const model = buildPaletteImageModel(system, mode, health);
      expect(model.cells).toHaveLength(96);
      expect(model.seed).toBe('#2563eb');
      expect(model.mode).toBe(mode);
      expect(model.health).toEqual({ pass: 520, warn: 0, fail: 0, pairs: 520 });
    }
    const unvalidated = buildPaletteImageModel(system, 'light', null);
    expect(unvalidated.health).toBeNull();
  });

  it('filename is seed + mode, sanitised for oklch seeds', () => {
    expect(paletteImageFilename('#2563eb', 'light'))
      .toBe('palette-2563eb-light.png');
    expect(paletteImageFilename('oklch(0.55 0.15 260)', 'dark-high-contrast'))
      .toBe('palette-oklch-0-55-0-15-260-dark-high-contrast.png');
    expect(buildPaletteImageModel(system, 'dark', health).filename)
      .toBe('palette-2563eb-dark.png');
  });
});
