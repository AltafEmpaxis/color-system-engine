// Palette image export (studio feature, 2026-12-26): one PNG showing
// every solved shade with its name and details.
//
// Research verdict (canvas vs SVG-to-PNG): Canvas 2D is the honest
// zero-dependency route. Its default colour space is sRGB, PNG encoding
// is lossless, and no font file has to be embedded or fetched (an SVG
// rasterised through an <img> cannot use page fonts and would need the
// font embedded as data, which breaks the zero-dependency rule).
// Layout numbers below are exact and deterministic; glyph rasterisation
// itself is the operating system's, so the same system can produce
// pixel-different text edges on different machines. That limit is
// stated, not hidden.
//
// Real tokens are family-step (primary-1 .. primary-12). The familiar
// 50..1000 numbers are a Material-style label mapping only, printed
// with "≈" and explained in the image footer; they are never the token
// name. WCAG ratios reuse core contrastRatio/bestOnColor (WCAG 2.2
// relative luminance, L = 0.2126R + 0.7152G + 0.0722B on linearised
// sRGB, ratio = (L1 + 0.05) / (L2 + 0.05)) and are truncated to two
// decimals, never rounded up, so 4.499:1 can never print as 4.50:1.
import { FAMILIES, core, stepAt } from './engine';
import type { ColorSystem, FamilyName, ModeKey } from './engine';

export const PALETTE_IMAGE_WIDTH = 2400;
export const PALETTE_IMAGE_HEIGHT = 1600;

/**
 * The one main colour: primary step 9, role solid, mapped label 800.
 * It is named in words (MAIN), never by colour alone, so the PNG
 * stays readable in greyscale and for colour-blind readers.
 */
export const MAIN_FAMILY = 'primary';
export const MAIN_STEP = 9;
export const MAIN_BADGE = {
  width: 84,
  height: 36,
  fontSize: 24,
  fontWeight: 700,
  borderWidth: 6,
  /** Gap from the main cell's right edge. */
  rightGap: 16,
} as const;

/** Material-style label for steps 1..12 (mapping only, see header). */
export const STEP_LABEL_MAPPING: readonly number[] = [
  50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950, 1000,
];

export interface PaletteImageCell {
  family: FamilyName;
  step: number;
  /** Real token name, e.g. "primary-9". */
  name: string;
  /** Material-style mapped label, e.g. 800 for step 9. */
  mappedLabel: number;
  role: string;
  hex: string;
  /** Black or white, whichever measures the higher WCAG ratio. */
  textHex: '#000000' | '#FFFFFF';
  /** Exact WCAG 2.2 ratio of textHex on hex, 1..21. */
  contrast: number;
  /** Truncated (never rounded up) two-decimal ratio text, e.g. "5.17". */
  contrastText: string;
  /** True when the solved colour is outside sRGB (hex is gamut-mapped). */
  outsideSrgb: boolean;
  /** True only for primary-9, the one main colour. */
  isMain: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PaletteImageModel {
  width: number;
  height: number;
  seed: string;
  mode: ModeKey;
  modeLabel: string;
  /** Declared-pair health, when validation ran; null = not shown. */
  health: { pass: number; warn: number; fail: number; pairs: number } | null;
  backgroundHex: string;
  titleHex: string;
  mutedHex: string;
  families: readonly FamilyName[];
  cells: PaletteImageCell[];
  filename: string;
  /** Header line 1: seed, main colour name + hex, mode, health. */
  seedLine: string;
  /** Header line 2: the 50 / 800 MAIN / 1000 legend. */
  legendLine: string;
  /**
   * MAIN badge geometry + colours. Light modes: black badge, white
   * text, white border. Dark modes: white badge, black text, black
   * border. The same border colour outlines the main cell at 6px
   * (inverted), so the cell is findable even at thumbnail size.
   */
  mainBadge: {
    x: number;
    y: number;
    width: number;
    height: number;
    fontSize: number;
    borderWidth: number;
    backgroundHex: '#000000' | '#FFFFFF';
    textHex: '#000000' | '#FFFFFF';
    borderHex: '#000000' | '#FFFFFF';
    cellBorderHex: '#000000' | '#FFFFFF';
  };
}

// Exact geometry: margin 64, grid 2272 wide = 8*277 + 7*8 gaps,
// grid 1182 tall = 12*93 + 11*6 gaps. Header above, footer below.
const MARGIN = 64;
const GRID_TOP = 284;
const CELL_W = 277;
const CELL_H = 93;
const GAP_X = 8;
const GAP_Y = 6;

const MODE_LABELS: Record<ModeKey, string> = {
  light: 'Light',
  dark: 'Dark',
  'light-high-contrast': 'Light + high contrast',
  'dark-high-contrast': 'Dark + high contrast',
};

/** Truncate to two decimals so a ratio is never rounded up. */
export function formatContrast(ratio: number): string {
  return (Math.floor(ratio * 100) / 100).toFixed(2);
}

export function paletteImageFilename(seed: string, mode: ModeKey): string {
  const slug = seed.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'seed';
  return `palette-${slug}-${mode}.png`;
}

export function buildPaletteImageModel(
  system: ColorSystem,
  mode: ModeKey,
  health: PaletteImageModel['health'],
): PaletteImageModel {
  const cells: PaletteImageCell[] = [];
  FAMILIES.forEach((family, column) => {
    for (let step = 1; step <= 12; step += 1) {
      const color = stepAt(system, mode, family, step);
      if (!color) {
        throw new Error(`palette image: missing ${family}-${step} in ${mode}`);
      }
      const hex = color.hex.toUpperCase();
      const textHex = core.bestOnColor(hex);
      const contrast = core.contrastRatio(textHex, hex);
      cells.push({
        family,
        step,
        name: `${family}-${step}`,
        mappedLabel: STEP_LABEL_MAPPING[step - 1]!,
        role: color.role,
        hex,
        textHex,
        contrast,
        contrastText: formatContrast(contrast),
        outsideSrgb: !color.inSrgb,
        isMain: family === MAIN_FAMILY && step === MAIN_STEP,
        x: MARGIN + column * (CELL_W + GAP_X),
        y: GRID_TOP + (step - 1) * (CELL_H + GAP_Y),
        width: CELL_W,
        height: CELL_H,
      });
    }
  });
  const neutral = (step: number, fallback: string): string =>
    stepAt(system, mode, 'neutral', step)?.hex.toUpperCase() ?? fallback;
  const main = cells.find((c) => c.isMain);
  if (!main) throw new Error('palette image: main colour primary-9 missing');
  const dark = mode.startsWith('dark');
  const healthText = health
    ? `Health ${health.pass} pass / ${health.warn} warn / ${health.fail} fail (${health.pairs} declared pairs)`
    : 'Health not validated';
  return {
    width: PALETTE_IMAGE_WIDTH,
    height: PALETTE_IMAGE_HEIGHT,
    seed: system.config.seed,
    mode,
    modeLabel: MODE_LABELS[mode],
    health,
    backgroundHex: neutral(1, '#FFFFFF'),
    titleHex: neutral(12, '#000000'),
    mutedHex: neutral(11, '#444444'),
    families: FAMILIES,
    cells,
    filename: paletteImageFilename(system.config.seed, mode),
    seedLine:
      `Seed ${system.config.seed}  ·  Main colour ${main.name} ≈${main.mappedLabel} ${main.hex} (${main.role})` +
      `  ·  Mode ${MODE_LABELS[mode]}  ·  ${healthText}`,
    legendLine:
      'Legend: ≈50 is step 1 (lightest)  ·  ≈800 MAIN is primary-9, the main colour (solid)' +
      '  ·  ≈1000 is step 12 (darkest). Real token is family-step; ≈50–1000 is a Material-style label mapping only.',
    mainBadge: {
      x: main.x + main.width - MAIN_BADGE.rightGap - MAIN_BADGE.width,
      // Bottom-right, 12px above the cell bottom (93 - 12 - 36 = 45).
      // Centred vertically it covered the "≈800" name text, whose
      // baseline is at +34; at +45 the badge clears the name line.
      y: main.y + 45,
      width: MAIN_BADGE.width,
      height: MAIN_BADGE.height,
      fontSize: MAIN_BADGE.fontSize,
      borderWidth: MAIN_BADGE.borderWidth,
      backgroundHex: dark ? '#FFFFFF' : '#000000',
      textHex: dark ? '#000000' : '#FFFFFF',
      borderHex: dark ? '#000000' : '#FFFFFF',
      cellBorderHex: dark ? '#FFFFFF' : '#000000',
    },
  };
}

const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MONO = 'ui-monospace, SFMono-Regular, Consolas, monospace';

/** Draw text, shrinking the font (never truncating) until it fits. */
function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  weight: number,
  size: number,
  family: string,
): void {
  let px = size;
  ctx.font = `${weight} ${px}px ${family}`;
  while (px > 12 && ctx.measureText(text).width > maxWidth) {
    px -= 1;
    ctx.font = `${weight} ${px}px ${family}`;
  }
  ctx.fillText(text, x, y);
}

export function drawPaletteImage(
  canvas: HTMLCanvasElement,
  model: PaletteImageModel,
): void {
  canvas.width = model.width;
  canvas.height = model.height;
  const ctx = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' });
  if (!ctx) throw new Error('palette image: canvas 2d context unavailable');
  ctx.fillStyle = model.backgroundHex;
  ctx.fillRect(0, 0, model.width, model.height);
  ctx.textBaseline = 'alphabetic';

  // Header: title, then seed + main colour / mode / health, then the
  // 50 / 800 MAIN / 1000 legend. Both lines come from the model so
  // the printed words are exactly the tested words.
  ctx.fillStyle = model.titleHex;
  fitText(ctx, 'Color System Engine — Palette', MARGIN, 118, 1600, 700, 56, SANS);
  ctx.fillStyle = model.mutedHex;
  fitText(
    ctx, model.seedLine,
    MARGIN, 172, model.width - MARGIN * 2, 400, 30, SANS,
  );
  fitText(
    ctx, model.legendLine,
    MARGIN, 216, model.width - MARGIN * 2, 400, 26, SANS,
  );

  // Family column headers.
  ctx.fillStyle = model.titleHex;
  model.families.forEach((family, column) => {
    const x = MARGIN + column * (CELL_W + GAP_X);
    fitText(ctx, family, x + 2, GRID_TOP - 16, CELL_W - 4, 700, 28, SANS);
  });

  // Shade cells: name + mapped label, hex, WCAG ratio + role.
  for (const cell of model.cells) {
    ctx.fillStyle = cell.hex;
    ctx.beginPath();
    ctx.roundRect(cell.x, cell.y, cell.width, cell.height, 12);
    ctx.fill();
    ctx.fillStyle = cell.textHex;
    const inner = cell.width - 32;
    fitText(
      ctx, `${cell.name}  ≈${cell.mappedLabel}`,
      cell.x + 16, cell.y + 34, inner, 700, 26, SANS,
    );
    fitText(ctx, cell.hex, cell.x + 16, cell.y + 62, inner, 400, 24, MONO);
    fitText(
      ctx,
      `WCAG ${cell.contrastText}:1 · ${cell.role}${cell.outsideSrgb ? ' · P3→sRGB' : ''}`,
      // Main cell: keep this line clear of the badge (badge left edge
      // is cell +177, so the text column ends at +161).
      cell.x + 16, cell.y + 84, cell.isMain ? 145 : inner, 400, 19, SANS,
    );
    if (cell.isMain) {
      const badge = model.mainBadge;
      // 6px cell border, fully inside the cell (path inset by half
      // the line width), so no neighbour cell is covered.
      ctx.strokeStyle = badge.cellBorderHex;
      ctx.lineWidth = badge.borderWidth;
      ctx.beginPath();
      ctx.roundRect(
        cell.x + badge.borderWidth / 2, cell.y + badge.borderWidth / 2,
        cell.width - badge.borderWidth, cell.height - badge.borderWidth, 9,
      );
      ctx.stroke();
      // MAIN badge 84x36, font 24 bold, 6px border. The word is the
      // identity; black/white is only the carrier.
      ctx.fillStyle = badge.backgroundHex;
      ctx.beginPath();
      ctx.roundRect(badge.x, badge.y, badge.width, badge.height, 8);
      ctx.fill();
      ctx.strokeStyle = badge.borderHex;
      ctx.lineWidth = badge.borderWidth;
      ctx.beginPath();
      ctx.roundRect(
        badge.x + badge.borderWidth / 2, badge.y + badge.borderWidth / 2,
        badge.width - badge.borderWidth, badge.height - badge.borderWidth, 6,
      );
      ctx.stroke();
      ctx.fillStyle = badge.textHex;
      ctx.font = `${MAIN_BADGE.fontWeight} ${badge.fontSize}px ${SANS}`;
      ctx.textAlign = 'center';
      // Baseline: centre 18 + cap-height/2 (~8.6 at 24px) = +27.
      ctx.fillText('MAIN', badge.x + badge.width / 2, badge.y + 27);
      ctx.textAlign = 'left';
    }
  }

  // Footer: encoding honesty, in the image itself.
  ctx.fillStyle = model.mutedHex;
  fitText(
    ctx,
    'sRGB PNG (2400×1600). Hex is the CSS Color 4 gamut-mapped sRGB value; Display P3 colours convert to sRGB. WCAG 2.2 ratios truncated, never rounded up.',
    MARGIN, model.height - 48, model.width - MARGIN * 2, 400, 24, SANS,
  );
}

/** Render and download the palette PNG for the current system + mode. */
export async function downloadPaletteImage(
  system: ColorSystem,
  mode: ModeKey,
  health: PaletteImageModel['health'],
): Promise<string> {
  const model = buildPaletteImageModel(system, mode, health);
  const canvas = document.createElement('canvas');
  drawPaletteImage(canvas, model);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/png');
  });
  if (!blob || blob.type !== 'image/png') {
    throw new Error('palette image: browser did not produce a PNG');
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = model.filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return model.filename;
}
