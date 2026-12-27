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
  MAIN_BADGE, STEP_LABEL_MAPPING, buildPaletteImageModel, formatContrast,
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

  it('exactly one main colour: primary-9, solid, mapped 800', () => {
    for (const mode of MODES) {
      const model = buildPaletteImageModel(system, mode, health);
      const mains = model.cells.filter((c) => c.isMain);
      expect(mains).toHaveLength(1);
      expect(mains[0]!.name).toBe('primary-9');
      expect(mains[0]!.step).toBe(9);
      expect(mains[0]!.role).toBe('solid');
      expect(mains[0]!.mappedLabel).toBe(800);
      // No other family step 9 is main.
      expect(model.cells.filter((c) => c.step === 9 && !c.isMain))
        .toHaveLength(7);
    }
  });

  it('MAIN badge geometry is exact: 84x36, font 24 bold, border 6', () => {
    expect(MAIN_BADGE).toEqual({
      width: 84, height: 36, fontSize: 24, fontWeight: 700,
      borderWidth: 6, rightGap: 16,
    });
    const model = buildPaletteImageModel(system, 'light', health);
    const main = model.cells.find((c) => c.isMain)!;
    const badge = model.mainBadge;
    expect(badge.width).toBe(84);
    expect(badge.height).toBe(36);
    expect(badge.fontSize).toBe(24);
    expect(badge.borderWidth).toBe(6);
    // Badge sits fully inside the main cell, 16px from its right edge
    // and 12px above its bottom (93 - 12 - 36 = 45), clear of the
    // name line whose baseline is at +34.
    expect(badge.x).toBe(main.x + main.width - 16 - 84);
    expect(badge.y).toBe(main.y + 45);
    expect(badge.y + badge.height).toBe(main.y + main.height - 12);
    expect(badge.x).toBeGreaterThanOrEqual(main.x);
    expect(badge.x + badge.width).toBeLessThanOrEqual(main.x + main.width);
    expect(badge.y + badge.height).toBeLessThanOrEqual(main.y + main.height);
    // Text column (name/hex/WCAG starts at +16) keeps clear of the
    // badge: badge left edge is at cell +177.
    expect(badge.x - main.x).toBe(177);
  });

  it('badge is black in light modes, white in dark modes', () => {
    const light = buildPaletteImageModel(system, 'light', health).mainBadge;
    expect(light.backgroundHex).toBe('#000000');
    expect(light.textHex).toBe('#FFFFFF');
    expect(light.borderHex).toBe('#FFFFFF');
    expect(light.cellBorderHex).toBe('#000000');
    const lightHc = buildPaletteImageModel(
      system, 'light-high-contrast', health).mainBadge;
    expect(lightHc.backgroundHex).toBe('#000000');
    const dark = buildPaletteImageModel(system, 'dark', health).mainBadge;
    expect(dark.backgroundHex).toBe('#FFFFFF');
    expect(dark.textHex).toBe('#000000');
    expect(dark.borderHex).toBe('#000000');
    expect(dark.cellBorderHex).toBe('#FFFFFF');
    const darkHc = buildPaletteImageModel(
      system, 'dark-high-contrast', health).mainBadge;
    expect(darkHc.backgroundHex).toBe('#FFFFFF');
  });

  it('header seed line names the main colour, legend has 50/800 MAIN/1000', () => {
    const model = buildPaletteImageModel(system, 'light', health);
    const main = model.cells.find((c) => c.isMain)!;
    expect(model.seedLine).toContain('Seed #2563eb');
    expect(model.seedLine).toContain(`Main colour primary-9 ≈800 ${main.hex} (solid)`);
    expect(model.seedLine).toContain('Mode Light');
    expect(model.legendLine).toContain('≈50');
    expect(model.legendLine).toContain('≈800 MAIN');
    expect(model.legendLine).toContain('primary-9');
    expect(model.legendLine).toContain('≈1000');
    const dark = buildPaletteImageModel(system, 'dark', null);
    expect(dark.seedLine).toContain('Mode Dark');
    expect(dark.seedLine).toContain('Health not validated');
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
