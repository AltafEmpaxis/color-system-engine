/**
 * Studio regression guards for the 2026-12-27 measured defects:
 * disclosure onToggle null crash, undo/redo off-by-one, deep-links
 * overwritten by the config hash, slider clear committing 0, 36px
 * lock/pin targets, and the premium tint contract. Pure logic is
 * tested directly; the CSS/source contracts are asserted as text
 * because the studio has no DOM test environment.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildHash, parseHash } from '../src/deep-link';
import { ErrorBoundary } from '../src/error-boundary';
import { pushStep, redoStep, undoStep } from '../src/history';
import { parseSliderText } from '../src/slider-input';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('undo/redo transitions land exactly one step', () => {
  it('commit A->B->C, undo twice, redo twice, with no skipped state', () => {
    let step = pushStep<string>([], 'A', 'B');
    step = pushStep(step.past, step.present, 'C');
    expect(step).toEqual({ past: ['A', 'B'], present: 'C', future: [] });

    const back1 = undoStep(step.past, step.present, step.future)!;
    expect(back1.present).toBe('B');
    const back2 = undoStep(back1.past, back1.present, back1.future)!;
    expect(back2.present).toBe('A');
    expect(undoStep(back2.past, back2.present, back2.future)).toBeNull();

    const fwd1 = redoStep(back2.past, back2.present, back2.future)!;
    expect(fwd1.present).toBe('B');
    const fwd2 = redoStep(fwd1.past, fwd1.present, fwd1.future)!;
    expect(fwd2.present).toBe('C');
    expect(redoStep(fwd2.past, fwd2.present, fwd2.future)).toBeNull();
  });

  it('a new commit after undo clears the redo branch', () => {
    const step = pushStep(['A'], 'B', 'C');
    const back = undoStep(step.past, step.present, step.future)!;
    const branched = pushStep(back.past, back.present, 'D');
    expect(branched).toEqual({ past: ['A', 'B'], present: 'D', future: [] });
  });
});

describe('deep-link hash keeps config and section together', () => {
  it('parses bare section, bare code, and combined hashes', () => {
    expect(parseHash('#understand-laws'))
      .toEqual({ code: null, section: 'understand-laws', unknown: false });
    expect(parseHash('#cse1.abc'))
      .toEqual({ code: 'cse1.abc', section: null, unknown: false });
    expect(parseHash('#cse1.abc@health'))
      .toEqual({ code: 'cse1.abc', section: 'health', unknown: false });
    expect(parseHash('')).toEqual({ code: null, section: null, unknown: false });
    expect(parseHash('#something-else').unknown).toBe(true);
  });

  it('writing the config hash preserves the section suffix', () => {
    const parsed = parseHash('#understand-laws');
    expect(buildHash('cse1.xyz', parsed.section)).toBe('#cse1.xyz@understand-laws');
    expect(buildHash('cse1.xyz', null)).toBe('#cse1.xyz');
  });
});

describe('slider number field: clearing commits nothing', () => {
  it('empty and partial text return null, never 0', () => {
    expect(parseSliderText('', 0, 360)).toBeNull();
    expect(parseSliderText('  ', 0, 360)).toBeNull();
    expect(parseSliderText('-', 0, 360)).toBeNull();
    expect(parseSliderText('abc', 0, 360)).toBeNull();
  });

  it('finite text commits clamped to range', () => {
    expect(parseSliderText('0', 0, 360)).toBe(0);
    expect(parseSliderText('12.5', 0, 360)).toBe(12.5);
    expect(parseSliderText('999', 0, 360)).toBe(360);
    expect(parseSliderText('-4', 0, 360)).toBe(0);
  });
});

describe('error boundary renders a recoverable fallback', () => {
  it('derived error state shows reload copy instead of a white screen', () => {
    // renderToString does not run boundaries, so drive the state
    // transition React performs and render the fallback it selects.
    const boundary = new ErrorBoundary({ children: null });
    boundary.state = ErrorBoundary.getDerivedStateFromError(
      new Error('boom-marker'));
    const html = renderToString(boundary.render() as React.ReactElement);
    expect(html).toContain('Something broke in the studio');
    expect(html).toContain('Reload the studio');
    expect(html).toContain('boom-marker');
    // And main.tsx actually mounts it around App.
    expect(read('src/main.tsx')).toContain('<ErrorBoundary>');
  });
});

describe('source contracts', () => {
  it('disclosure onToggle captures open before the deferred updater', () => {
    const src = read('src/understand.tsx');
    expect(src).toContain('const isOpen = event.currentTarget.open;');
    expect(src).not.toContain('[id]: event.currentTarget.open');
  });

  it('no history side effects inside state updaters', () => {
    const src = read('src/App.tsx');
    expect(src).not.toMatch(/setPast\(\(entries\) => \{/);
    expect(src).not.toMatch(/setFuture\(\(entries\) => \{/);
  });

  it('lock/pin/wrap pills are a real 44px', () => {
    const css = read('src/styles.css');
    const block = css.match(/\.lock-toggle, \.pin-toggle, \.wrap-toggle \{[^}]+\}/)?.[0] ?? '';
    expect(block).toContain('min-height: 44px');
    expect(css).not.toContain('.lock-toggle::after');
  });

  it('premium tint mixes, HC tint 0, essential borders untinted', () => {
    const css = read('src/styles.css');
    expect(css).toContain(
      '--surface-card: color-mix(in oklab, var(--bg-subtle) 82%, var(--primary-2) 18%);');
    expect(css).toContain(
      '--surface-well: color-mix(in oklab, var(--component) 85%, var(--primary-2) 15%);');
    expect(css).toContain(
      '--line-hairline: color-mix(in oklab, var(--border-subtle) 75%, var(--primary-6) 25%);');
    const hc = css.match(
      /\.studio\[data-mode='light-hc'\][^{]+\{[^}]+\}/)?.[0] ?? '';
    expect(hc).toContain('--surface-card: var(--bg-subtle);');
    expect(hc).toContain('--surface-well: var(--component);');
    expect(hc).toContain('--line-hairline: var(--border);');
    // Essential borders never go through color-mix.
    expect(css).not.toMatch(/--line-(control|strong): color-mix/);
    // App exposes the two tint source steps.
    const app = read('src/App.tsx');
    expect(app).toContain("'--primary-2': hex('primary', 2)");
    expect(app).toContain("'--primary-6': hex('primary', 6)");
  });

  it('MAIN badge: primary step 9 only, 44x20, aria says main colour', () => {
    const preview = read('src/preview.tsx');
    expect(preview).toContain(
      "const isMain = family === 'primary' && step.step === 9;");
    expect(preview).toContain(
      '<span className="main-badge" aria-hidden="true">MAIN</span>');
    expect(preview).toContain("${isMain ? ', main colour' : ''}");
    expect(preview).toContain('MAIN — main colour (≈800)');
    const app = read('src/App.tsx');
    expect(app).toContain('MAIN marks the main colour:');
    expect(app).toContain('primary step 9 (≈800, solid)');
    const css = read('src/styles.css');
    const badge = css.match(/\.main-badge \{[^}]+\}/)?.[0] ?? '';
    expect(badge).toContain('width: 44px; height: 20px;');
    // Light: black badge, white text. Dark: white badge, black text.
    expect(badge).toContain('background: #000000; color: #ffffff;');
    const darkBadge = css.match(
      /\.studio\[data-mode\^='dark'\] \.main-badge \{[^}]+\}/)?.[0] ?? '';
    expect(darkBadge).toContain('background: #ffffff; color: #000000;');
    // Forced colours: the MAIN word keeps a system colour pair.
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    const forcedBadge = forced.match(/\.main-badge \{[^}]+\}/)?.[0] ?? '';
    expect(forcedBadge).toContain('background: ButtonText; color: ButtonFace;');
  });
});
