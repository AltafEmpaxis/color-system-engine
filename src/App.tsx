// Color System Studio — one seed -> verified system -> export.
// Design spec 2026-12-24 (Mira): de-boxed sections, quiet neutral chrome
// from generated roles only, colour as hero, mode in header, Understand
// after Export. Functionality unchanged; page rethemes seed/mode/HC via
// CSS vars, data-mode selects elevation recipes only.
import {
  useCallback, useEffect, useMemo, useRef, useState, type CSSProperties,
} from 'react';
import {
  FAMILIES, MODES, adapters, categoricalReport, cvdCssColor, engineReady,
  engineStatus, formatOklchSafe,
  pairMetric, pairStatus, pairThreshold, parseSeed, solver, stepAt, validator,
  type CategoricalReport, type ColorSystem, type CvdType, type FamilyName,
  type GamutTarget,
  type Harmony, type ModeKey, type NeutralTemperature, type SystemConfig,
  type SystemLocks,
} from './engine';
import { DEFAULT_CONFIG, MOOD_PRESETS } from './content';
import { buildHash, parseHash } from './deep-link';
import { pushStep, redoStep, undoStep } from './history';
import { downloadPaletteImage } from './palette-image';
import { parseSliderText } from './slider-input';
import { BrandSeedsPanel } from './brand-seeds';
import { PaletteGrid, ProductPreview } from './preview';
import { Understand } from './understand';
import { ChevronIcon, LockToggle, Segmented, StatusIcon, downloadFile, useCopy } from './ui';

const HARMONY_OPTIONS: { value: Harmony; label: string; hint: string }[] = [
  { value: 'analogous', label: 'Analogous', hint: 'Neighbouring hues. Calm, cohesive, lowest collision risk.' },
  { value: 'complementary', label: 'Complementary', hint: 'Opposite hue. Maximum contrast of character; watch semantic collisions.' },
  { value: 'split', label: 'Split', hint: 'Two hues flanking the complement. Contrast with less tension.' },
  { value: 'triadic', label: 'Triadic', hint: 'Three hues 120° apart. Playful and balanced when energy is controlled.' },
  { value: 'tetradic', label: 'Tetradic', hint: 'Two complementary pairs. Rich, and the easiest to make noisy.' },
  { value: 'mono', label: 'Mono', hint: 'One hue family only. Quiet, dense, enterprise-friendly.' },
];

const CVD_ROWS: { key: CvdType | 'original'; label: string; sub?: string }[] = [
  { key: 'original', label: 'Original' },
  { key: 'protan', label: 'Protan', sub: 'red-blind' },
  { key: 'deutan', label: 'Deutan', sub: 'green-blind' },
  { key: 'tritan', label: 'Tritan', sub: 'blue-blind, approximate' },
];

const SEMANTIC_FAMILIES: FamilyName[] = ['success', 'warning', 'danger', 'info'];
const NAV = [
  { id: 'create', label: 'Create' }, { id: 'see', label: 'See' },
  { id: 'health', label: 'Health' }, { id: 'export', label: 'Export' },
  { id: 'understand', label: 'Understand' },
] as const;

/* Presentation-only adapter grouping (spec §7.2); behaviour untouched. */
const NATIVE_ADAPTERS = new Set(['css', 'tailwind', 'mui', 'dtcg', 'json', 'compose', 'dataviz']);
const adapterGroup = (id: string): 'native' | 'mapping' =>
  NATIVE_ADAPTERS.has(id) ? 'native' : 'mapping';

function honestyCaption(adapter: { id: string; honesty: string }): { kind: string; text: string } {
  const native = adapterGroup(adapter.id) === 'native';
  let text = adapter.honesty
    .replace(/^Native format:\s*/i, '')
    .replace(/^Native\s+/i, '')
    .replace(/^Naming\/mapping[^.]*\.\s*/i, '')
    .replace(/^Mapping:\s*/i, '');
  text = text.charAt(0).toUpperCase() + text.slice(1);
  return { kind: native ? 'Native format.' : 'Naming mapping.', text };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
function useMedia(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

/** Generated-role vars + semantic aliases (spec §1.1). */
function systemVars(system: ColorSystem | null, mode: ModeKey): CSSProperties {
  if (!system) return {};
  const hex = (family: FamilyName, step: number) => stepAt(system, mode, family, step)?.hex;
  const vars: Record<string, string | undefined> = {
    '--bg': hex('neutral', 1), '--bg-subtle': hex('neutral', 2),
    '--component': hex('neutral', 3), '--component-hover': hex('neutral', 4),
    // Boundary/focus steps proven >=3:1 and text pairs >=4.5:1 across
    // 4 seeds x 4 modes (QA fix round probe): control border neutral 8
    // (was 7, 1.59-1.78), strong neutral 9, focus primary 11 (was 8,
    // 2.84 on wells), status line step 10 (was 7, 1.54-1.61).
    '--component-active': hex('neutral', 5), '--border-subtle': hex('neutral', 6),
    '--border': hex('neutral', 8), '--border-strong': hex('neutral', 9),
    '--text-low': hex('neutral', 11), '--text-high': hex('neutral', 12),
    // Steps 2/6 feed only the studio's own surface tint (styles.css
    // color-mix); exported tokens never see them.
    '--primary-2': hex('primary', 2), '--primary-6': hex('primary', 6),
    '--primary-bg': hex('primary', 3), '--primary-bg-hover': hex('primary', 4),
    '--primary-border': hex('primary', 9), '--primary-solid': hex('primary', 9),
    '--primary-solid-hover': hex('primary', 10), '--primary-text': hex('primary', 11),
    '--on-primary': stepAt(system, mode, 'primary', 9)?.onHex ?? hex('neutral', 1),
    // Hover pair proven together: step-10 onHex on step 10 >=4.54
    // (step-9 onHex on step 10 was 4.27).
    '--on-primary-hover': stepAt(system, mode, 'primary', 10)?.onHex ?? hex('neutral', 1),
    '--focus': hex('primary', 11),
  };
  for (const family of SEMANTIC_FAMILIES) {
    vars[`--${family}-bg`] = hex(family, 3);
    vars[`--${family}-border`] = hex(family, 10);
    vars[`--${family}-text`] = hex(family, 11);
    vars[`--${family}-solid`] = hex(family, 9);
  }
  return Object.fromEntries(
    Object.entries(vars).filter(([, v]) => v !== undefined)) as CSSProperties;
}

const DATA_MODE: Record<ModeKey, string> = {
  light: 'light', dark: 'dark',
  'light-high-contrast': 'light-hc', 'dark-high-contrast': 'dark-hc',
};
const MODE_SHORT: Record<ModeKey, string> = {
  light: 'Light', dark: 'Dark',
  'light-high-contrast': 'Light HC', 'dark-high-contrast': 'Dark HC',
};

function SectionHead(props: { index: string; name: string; title: string; lede: React.ReactNode }) {
  return (
    <div className="section-head">
      <p className="eyebrow">{props.index} · {props.name}</p>
      <h2 id={`${props.name.toLowerCase()}-title`}>{props.title}</h2>
      <p className="section-lede">{props.lede}</p>
    </div>
  );
}

function SliderRow(props: {
  id: string; label: string; min: number; max: number; step: number;
  value: number; digits: number; disabled?: boolean;
  describedBy?: string; onChange: (value: number) => void;
  trailing?: React.ReactNode;
}) {
  // Never feed NaN to a range/number input (grey-seed hue is null upstream;
  // the display fallback is chosen by the caller, this is the last guard).
  const value = Number.isFinite(props.value) ? props.value : props.min;
  const fill = ((value - props.min) / (props.max - props.min)) * 100;
  // Draft text while typing: clearing the field shows empty and commits
  // nothing (it used to commit 0); blur drops the draft and the field
  // shows the real value again.
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="slider-row">
      <div className="slider-label-row">
        <label htmlFor={props.id}>{props.label}</label>
        {props.trailing}
        <input type="number" aria-label={`${props.label} value`}
          min={props.min} max={props.max} step={props.step}
          value={draft ?? Number(value.toFixed(props.digits))}
          disabled={props.disabled}
          onChange={(e) => {
            const text = e.target.value;
            setDraft(text);
            const v = parseSliderText(text, props.min, props.max);
            if (v !== null) props.onChange(v);
          }}
          onBlur={() => setDraft(null)} />
      </div>
      <input id={props.id} type="range" min={props.min} max={props.max} step={props.step}
        value={value} disabled={props.disabled} aria-describedby={props.describedBy}
        style={{ '--fill': `${fill}%` } as CSSProperties}
        onChange={(e) => props.onChange(Number(e.target.value))} />
    </div>
  );
}

/**
 * Initial state: config from the share URL hash (`#cse1.…`, the reproduce
 * code) when present and valid; initial mode from the OS color-scheme
 * (and contrast) preference. A section/group target (`#understand-laws`
 * or `#cse1.…@understand-laws`) is kept alongside the code — the mount
 * effect scrolls to it, Understand opens the group, and the hash writer
 * preserves the suffix instead of overwriting the deep link.
 */
function readInitialState(): { config: SystemConfig; mode: ModeKey; section: string | null } {
  let config = DEFAULT_CONFIG;
  let section: string | null = null;
  if (typeof window !== 'undefined') {
    const parsed = parseHash(window.location.hash);
    section = parsed.section;
    if (parsed.code && engineStatus.solver) {
      try {
        config = solver.decodeConfig(parsed.code);
      } catch {
        config = DEFAULT_CONFIG;
      }
    }
  }
  let mode: ModeKey = 'light';
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const moreContrast = window.matchMedia('(prefers-contrast: more)').matches;
    mode = dark
      ? (moreContrast ? 'dark-high-contrast' : 'dark')
      : (moreContrast ? 'light-high-contrast' : 'light');
  }
  return { config, mode, section };
}

/** One background's categorical chart palette (D-138: charts must not lie;
 *  D-16/D-84: status is icon + label, never colour alone). Count, source,
 *  separation, background contrast and every warning come from the report
 *  itself — passes=false is always visible here and in the verdict. */
function CategoricalCard(props: { report: CategoricalReport }) {
  const r = props.report;
  const kind = r.passes ? 'success'
    : r.separation.severity === 'fail' || !r.background.passes
      ? 'danger' : 'warning';
  const status = r.passes
    ? 'Passes'
    : `Does not pass — severity ${r.separation.severity}`;
  const num = (v: number) => (Number.isFinite(v) ? v.toFixed(4) : '—');
  return (
    <article className={`chart-card${r.passes ? '' : ` chart-card-${kind}`}`}
      aria-label={`Categorical palette on ${r.mode} background: ${status}`}>
      <div className="chart-card-head">
        <h4>{r.mode === 'light' ? 'Light' : 'Dark'} background</h4>
        <span className={`chart-status chart-status-${kind}`}>
          <StatusIcon kind={kind} size={14} /> {status}
        </span>
      </div>
      <p className="caption">
        {r.count} series · source: {r.source}
        {r.source === 'solver'
          ? ' (series stored by the solver)'
          : ' (adapter-generated default)'} · background{' '}
        <span className="mono">{r.background.hex}</span>
      </p>
      <ul className="chart-swatches">
        {r.colors.map((color) => (
          <li key={color.index}>
            <span className="chart-swatch" style={{ backgroundColor: color.hex }}
              aria-hidden="true" />
            <span className="chart-swatch-label mono">
              {color.index} {color.hex}
            </span>
          </li>
        ))}
      </ul>
      <dl className="chart-metrics">
        <div>
          <dt>Min separation ΔEOK</dt>
          <dd className="mono">{num(r.separation.minDeltaE)}</dd>
        </div>
        <div>
          <dt>Min CVD separation</dt>
          <dd className="mono">
            {num(r.separation.minCvdDeltaE)} / {num(r.separation.threshold)}{' '}
            {r.separation.passes ? 'pass' : 'below threshold'}
          </dd>
        </div>
        <div>
          <dt>CVD by type</dt>
          <dd className="mono">
            protan {num(r.separation.byCvd.protan)} · deutan{' '}
            {num(r.separation.byCvd.deutan)} · tritan{' '}
            {num(r.separation.byCvd.tritan)}
          </dd>
        </div>
        <div>
          <dt>Min mark contrast</dt>
          <dd className="mono">
            {r.background.minContrast.toFixed(2)}:1 / {r.background.threshold}:1{' '}
            {r.background.passes ? 'pass' : 'fail'}
            {r.background.failingIndexes.length > 0
              ? ` — series ${r.background.failingIndexes.join(', ')} below`
              : ''}
          </dd>
        </div>
      </dl>
      {r.warnings.length > 0 ? (
        <ul className="chart-warnings">
          {r.warnings.map((warning) => (
            <li key={warning}>
              <StatusIcon kind={kind} size={14} /> <span>{warning}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="chart-clean">
          <StatusIcon kind="success" size={14} /> No warnings for this background.
        </p>
      )}
    </article>
  );
}

export default function App() {
  const [initialState] = useState(readInitialState);
  const [config, setConfigState] = useState<SystemConfig>(initialState.config);
  const configRef = useRef(config);
  const setConfig = useCallback((next: SystemConfig) => {
    configRef.current = next;
    setConfigState(next);
  }, []);
  const [past, setPast] = useState<SystemConfig[]>([]);
  const [future, setFuture] = useState<SystemConfig[]>([]);
  // Refs mirror past/future so every transition is computed from plain
  // values — never side effects inside a state updater (StrictMode
  // double-invokes updaters; that was the undo/redo off-by-one).
  const pastRef = useRef<SystemConfig[]>([]);
  const futureRef = useRef<SystemConfig[]>([]);
  const pendingBase = useRef<SystemConfig | null>(null);
  const historyTimer = useRef<number | undefined>(undefined);
  const crossfadeTimer = useRef<number | undefined>(undefined);
  const [mode, setModeState] = useState<ModeKey>(initialState.mode);
  const [crossfade, setCrossfade] = useState(false);
  const [seedText, setSeedText] = useState(initialState.config.seed);
  const [seedError, setSeedError] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [createFeedback, setCreateFeedback] = useState('');
  const [exportFeedback, setExportFeedback] = useState('');
  const [adapterId, setAdapterId] = useState<string>('');
  const [exportFilename, setExportFilename] = useState<string>('');
  const [wrapLines, setWrapLines] = useState(true);
  const [trayFade, setTrayFade] = useState(false);
  const trayRef = useRef<HTMLPreElement | null>(null);
  const [activeSection, setActiveSection] = useState<string>('create');
  const [headerHidden, setHeaderHidden] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [navFade, setNavFade] = useState({ left: false, right: true });
  const headerLock = useRef(false);
  const suppressHideUntil = useRef(0);
  const navRef = useRef<HTMLElement | null>(null);
  const modeButtonRef = useRef<HTMLButtonElement | null>(null);
  const verdictRef = useRef<HTMLParagraphElement | null>(null);
  const modeOptionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const modeRowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const harmonyRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { copy, feedback: copyFeedback, clearFeedback } = useCopy();
  const isDesktop = useMedia('(min-width: 900px)');
  // One-row header only where its min-content fits (QA: ~1090px at the
  // old 900 breakpoint); below 1100 the two-row header + mode menu stay.
  const isWideHeader = useMedia('(min-width: 1100px)');

  // 200ms colour crossfade for mode switches and Randomize; reduced
  // motion gets an instant change (no class, and CSS kills it too).
  const triggerCrossfade = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    window.clearTimeout(crossfadeTimer.current);
    setCrossfade(true);
    crossfadeTimer.current = window.setTimeout(() => setCrossfade(false), 200);
  }, []);

  const setMode = useCallback((next: ModeKey) => {
    setModeState(next);
    triggerCrossfade();
  }, [triggerCrossfade]);

  const setHistory = useCallback((nextPast: SystemConfig[], nextFuture: SystemConfig[]) => {
    pastRef.current = nextPast;
    futureRef.current = nextFuture;
    setPast(nextPast);
    setFuture(nextFuture);
  }, []);

  const commit = useCallback((next: SystemConfig) => {
    window.clearTimeout(historyTimer.current);
    // A live edit still inside its debounce window is a real step:
    // flush its base first so undo walks commit -> live -> base.
    const base = pendingBase.current;
    pendingBase.current = null;
    const flushed = base !== null && base !== configRef.current
      ? pushStep(pastRef.current, base, configRef.current)
      : null;
    const step = pushStep(
      flushed ? flushed.past : pastRef.current, configRef.current, next);
    setHistory(step.past, step.future);
    setConfig(step.present);
  }, [setConfig, setHistory]);

  const commitLive = useCallback((next: SystemConfig) => {
    if (pendingBase.current === null) pendingBase.current = configRef.current;
    setConfig(next);
    window.clearTimeout(historyTimer.current);
    historyTimer.current = window.setTimeout(() => {
      if (pendingBase.current !== null) {
        const base = pendingBase.current;
        pendingBase.current = null;
        const step = pushStep(pastRef.current, base, configRef.current);
        setHistory(step.past, step.future);
      }
    }, 600);
  }, [setConfig, setHistory]);

  const undo = useCallback(() => {
    window.clearTimeout(historyTimer.current);
    if (pendingBase.current !== null) {
      const base = pendingBase.current;
      pendingBase.current = null;
      // The live edit invalidates any older redo branch.
      setHistory(pastRef.current, [configRef.current]);
      setConfig(base);
      setSeedText(base.seed);
      return;
    }
    const step = undoStep(pastRef.current, configRef.current, futureRef.current);
    if (!step) return;
    setHistory(step.past, step.future);
    setConfig(step.present);
    setSeedText(step.present.seed);
  }, [setConfig, setHistory]);

  const redo = useCallback(() => {
    window.clearTimeout(historyTimer.current);
    if (pendingBase.current !== null) {
      // Flush the live edit; it clears the redo branch it invalidated.
      const base = pendingBase.current;
      pendingBase.current = null;
      const flushed = pushStep(pastRef.current, base, configRef.current);
      setHistory(flushed.past, flushed.future);
      return;
    }
    const step = redoStep(pastRef.current, configRef.current, futureRef.current);
    if (!step) return;
    setHistory(step.past, step.future);
    setConfig(step.present);
    setSeedText(step.present.seed);
  }, [setConfig, setHistory]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' ||
        target.tagName === 'INPUT' || target.isContentEditable)) return;
      event.preventDefault();
      if (event.shiftKey) redo(); else undo();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  /* Header hide-on-scroll (phone/tablet only, spec §2.1) + scroll-spy. */
  useEffect(() => {
    let lastY = window.scrollY;
    let downAccum = 0;
    let upAccum = 0;
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;
      if (window.innerWidth >= 1100 || headerLock.current || modeMenuOpen ||
        Date.now() < suppressHideUntil.current || y <= 48) {
        if (y <= 48) setHeaderHidden(false);
        downAccum = 0; upAccum = 0;
        return;
      }
      // Accumulate every step: a <=4px dead-zone that also advanced
      // lastY meant slow scrolls never accumulated (QA jitter defect).
      if (delta > 0) { downAccum += delta; upAccum = 0; }
      else if (delta < 0) { upAccum += -delta; downAccum = 0; }
      if (downAccum >= 64 && y > 96) { setHeaderHidden(true); downAccum = 0; }
      else if (upAccum >= 24) { setHeaderHidden(false); upAccum = 0; }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [modeMenuOpen]);

  useEffect(() => {
    if (!modeMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.mode-menu-wrap')) setModeMenuOpen(false);
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, [modeMenuOpen]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        }
      },
      { rootMargin: '-30% 0px -60% 0px' },
    );
    for (const item of NAV) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const updateNavFade = useCallback(() => {
    const el = navRef.current;
    if (!el) return;
    setNavFade({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);
  useEffect(() => {
    updateNavFade();
    window.addEventListener('resize', updateNavFade);
    return () => window.removeEventListener('resize', updateNavFade);
  }, [updateNavFade, isDesktop]);

  const built = useMemo((): { system: ColorSystem | null; error: string | null } => {
    if (!engineStatus.solver) {
      return { system: null, error: 'The solver module (color-system-engine/solver) does not export buildSystem yet, so no system can be generated. Controls still edit the config; See, Health, and Export fill in when the engine lands.' };
    }
    try {
      return { system: solver.buildSystem(config), error: null };
    } catch (error) {
      return { system: null, error: `buildSystem failed: ${errorMessage(error)}` };
    }
  }, [config]);

  const validation = useMemo(() => {
    if (!built.system) return { result: null, error: null as string | null };
    if (!engineStatus.validator) {
      return { result: null, error: 'The validator module (color-system-engine/validator) does not export validateSystem yet, so gates cannot be shown. No score is invented in its place.' };
    }
    try {
      return { result: validator.validateSystem(built.system), error: null };
    } catch (error) {
      return { result: null, error: `validateSystem failed: ${errorMessage(error)}` };
    }
  }, [built.system]);

  const chart = useMemo(
    () => (built.system ? categoricalReport(built.system) : null),
    [built.system]);

  const reproduceCode = useMemo(() => {
    if (!engineStatus.solver) return '';
    try { return solver.encodeConfig(config); } catch { return ''; }
  }, [config]);

  /* Share URL state: the config lives in the hash as its reproduce code,
     replaced (never pushed) so slider edits do not spam history. A
     section deep-link rides along as `@<section>` — writing the code
     preserves it, and an unknown hash is left exactly as found. */
  useEffect(() => {
    if (!reproduceCode) return;
    const parsed = parseHash(window.location.hash);
    if (parsed.unknown) return;
    const hash = buildHash(reproduceCode, parsed.section);
    if (window.location.hash !== hash) {
      window.history.replaceState(null, '', hash);
    }
  }, [reproduceCode]);

  const scrollToSection = useCallback((id: string, instant = false) => {
    suppressHideUntil.current = Date.now() + 2500;
    setHeaderHidden(false);
    setActiveSection(id.startsWith('understand-') ? 'understand' : id);
    document.getElementById(id)?.scrollIntoView({
      behavior: instant ? 'instant' : 'smooth',
    });
  }, []);

  /* Fresh load on a deep link: the browser cannot anchor-scroll to an
     element React has not rendered yet, so scroll once after mount
     (instant — a deep link lands, it does not travel). */
  const initialSection = initialState.section;
  useEffect(() => {
    if (!initialSection) return;
    // Two frames: first paint + any mount-effect layout must settle or
    // the scroll clamps against a shorter document.
    let inner = 0;
    const frame = window.requestAnimationFrame(() => {
      inner = window.requestAnimationFrame(() => {
        scrollToSection(initialSection, true);
      });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(inner);
    };
    // Mount only: later section changes arrive via nav/hashchange.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHash(window.location.hash);
      if (parsed.section) scrollToSection(parsed.section);
      if (!parsed.code || !engineStatus.solver) return;
      try {
        const decoded = solver.decodeConfig(parsed.code);
        if (solver.encodeConfig(decoded) === solver.encodeConfig(configRef.current)) return;
        setSeedText(decoded.seed);
        setSeedError('');
        commit(decoded);
      } catch {
        /* invalid shared code: keep the current system, say nothing false */
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [commit, scrollToSection]);

  /* In-page navigation scrolls and updates only the `@<section>` suffix,
     keeping the shareable config in the same hash. */
  const navigateToSection = useCallback((id: string) => {
    scrollToSection(id);
    if (!reproduceCode) return;
    const hash = buildHash(reproduceCode, id);
    if (window.location.hash !== hash) {
      window.history.replaceState(null, '', hash);
    }
  }, [reproduceCode, scrollToSection]);

  /* Preset mini-ramps from real buildSystem(preset) in current mode (§3.6). */
  const presetRamps = useMemo(() => MOOD_PRESETS.map((preset) => {
    if (!engineStatus.solver) return null;
    try {
      const system = solver.buildSystem({ ...DEFAULT_CONFIG, ...preset.config });
      const pick = (family: FamilyName, step: number) =>
        stepAt(system, mode, family, step)?.hex;
      const colors = [pick('primary', 3), pick('primary', 9), pick('secondary', 9),
        pick('accent', 9), pick('neutral', 9)];
      return colors.every(Boolean) ? (colors as string[]) : null;
    } catch { return null; }
  }), [mode]);

  const seedOklch = useMemo(
    () => parseSeed(config.seed) ?? built.system?.meta.seedOklch ?? null,
    [config.seed, built.system]);
  // Grey seed: hue is powerless (null), not 0. Keep the last real hue so
  // the slider has a sensible display position and raising chroma brings
  // that hue back; with no last hue the slider shows 0 for display only
  // and the seed itself stays `none` until the user moves hue/chroma.
  const [lastHue, setLastHue] = useState<number | null>(null);
  useEffect(() => {
    if (seedOklch && seedOklch.h !== null && Number.isFinite(seedOklch.h)) {
      setLastHue(seedOklch.h);
    }
  }, [seedOklch]);
  const hueDisplay = seedOklch?.h ?? lastHue ?? 0;
  const huePowerless = seedOklch !== null && seedOklch.h === null;
  const locks: SystemLocks = config.locks ?? {};
  const energy = config.energy ?? 1;
  const patchConfig = (patch: Partial<SystemConfig>) =>
    commit({ ...configRef.current, ...patch });
  const toggleLock = (key: keyof SystemLocks) => {
    const current = configRef.current;
    commit({ ...current, locks: { ...(current.locks ?? {}), [key]: !(current.locks?.[key] ?? false) } });
  };

  const seedDirty = seedText.trim() !== config.seed;
  const applySeedText = () => {
    const value = seedText.trim();
    if (!value) {
      setSeedError('Enter a seed color first, for example #2563eb or oklch(0.55 0.15 260).');
      return;
    }
    if (engineStatus.core && parseSeed(value) === null) {
      setSeedError(`“${value}” is not a color the engine can parse. Try a hex like #2563eb or oklch(0.55 0.15 260). Nothing changed.`);
      return;
    }
    setSeedError('');
    setCreateFeedback('');
    patchConfig({ seed: value });
  };

  const setSeedFromOklch = (patch: Partial<{ l: number; c: number; h: number }>) => {
    if (!seedOklch) return;
    if (patch.h !== undefined) setLastHue(patch.h);
    // Raising chroma on a grey seed applies the kept hue when one exists;
    // otherwise hue stays powerless (`none`) and the solver picks its
    // neutral hue — the 0 on the slider is display only, never authored.
    const base = seedOklch.h === null && patch.h === undefined &&
      patch.c !== undefined && patch.c > 0 && lastHue !== null
      ? { ...seedOklch, h: lastHue }
      : seedOklch;
    const seed = formatOklchSafe({ ...base, ...patch });
    setSeedText(seed);
    commitLive({ ...configRef.current, seed });
  };

  const randomize = () => {
    if (!engineStatus.solver) {
      setCreateFeedback('Randomize needs color-system-engine/solver randomConfig, which is not exported yet.');
      return;
    }
    try {
      const code = `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
      const result = solver.randomConfig(code, locks, configRef.current);
      triggerCrossfade();
      setSeedText(result.config.seed);
      setSeedError('');
      setCreateFeedback('Randomized. Locked settings kept; reproduce code is in Export.');
      commit(result.config);
    } catch (error) {
      setCreateFeedback(`Randomize failed: ${errorMessage(error)}`);
    }
  };

  const applyCode = () => {
    clearFeedback();
    const code = codeInput.trim();
    if (!code) { setExportFeedback('Paste a reproduce code first.'); return; }
    if (!engineStatus.solver) {
      setExportFeedback('Applying a code needs color-system-engine/solver decodeConfig, which is not exported yet.');
      return;
    }
    try {
      const decoded = solver.decodeConfig(code);
      setSeedText(decoded.seed);
      setExportFeedback('Reproduce code applied — this is the exact config it encodes.');
      commit(decoded);
    } catch (error) {
      setExportFeedback(`That code could not be decoded: ${errorMessage(error)} Nothing changed.`);
    }
  };

  const applyPreset = (preset: (typeof MOOD_PRESETS)[number]) => {
    const current = configRef.current;
    const currentLocks = current.locks ?? {};
    const next: SystemConfig = { ...current };
    if (!currentLocks.seed && preset.config.seed) next.seed = preset.config.seed;
    if (!currentLocks.harmony && preset.config.harmony) next.harmony = preset.config.harmony;
    if (!currentLocks.neutralTemperature && preset.config.neutralTemperature) {
      next.neutralTemperature = preset.config.neutralTemperature;
    }
    if (!currentLocks.energy && preset.config.energy !== undefined) next.energy = preset.config.energy;
    setSeedText(next.seed);
    setSeedError('');
    setCreateFeedback(`Applied “${preset.name}” (heuristic preset). Locked settings were kept.`);
    commit(next);
  };

  const togglePin = (family: FamilyName, step: number, hex: string) => {
    const current = configRef.current;
    const pins = { ...(current.pins ?? {}) };
    const key = `${family}-${step}`;
    if (key in pins) delete pins[key]; else pins[key] = hex;
    commit({ ...current, pins });
  };

  const applyFix = (patch: Partial<SystemConfig>) => {
    const current = configRef.current;
    commit({
      ...current, ...patch,
      pins: { ...(current.pins ?? {}), ...(patch.pins ?? {}) },
      locks: { ...(current.locks ?? {}), ...(patch.locks ?? {}) },
    });
    window.setTimeout(() => verdictRef.current?.focus({ preventScroll: false }), 50);
  };

  const selectedAdapter = adapters.find((a) => a.id === adapterId) ?? adapters[0];
  const exportFiles = useMemo(() => {
    if (!built.system || !selectedAdapter) return { files: [], error: null as string | null };
    try {
      return { files: selectedAdapter.export(built.system), error: null };
    } catch (error) {
      return { files: [], error: `${selectedAdapter.label} export failed: ${errorMessage(error)}` };
    }
  }, [built.system, selectedAdapter]);
  const selectedFile =
    exportFiles.files.find((f) => f.filename === exportFilename) ?? exportFiles.files[0];

  const gates = validation.result?.gates;
  const pairs = validation.result?.pairs ?? [];
  // Honest gate arithmetic (blocker 9): engine gates.warn/fail also fold
  // in diagnostic severities, so pair counts are derived from the pairs
  // themselves (pass+warn+fail = declared pairs) and diagnostics are
  // counted separately, never presented as pair warnings.
  const pairCounts = {
    pass: pairs.filter((pair) => pairStatus(pair) === 'pass').length,
    warn: pairs.filter((pair) => pairStatus(pair) === 'warn').length,
    fail: pairs.filter((pair) => pairStatus(pair) === 'fail').length,
  };
  const diagnostics = validation.result?.diagnostics ?? [];
  const extraDiagnostics = diagnostics.filter((d) => !d.id.startsWith('pair.'));
  const diagnosticWarnings = extraDiagnostics.filter((d) => d.severity === 'warning').length;
  const diagnosticErrors = extraDiagnostics.filter((d) => d.severity === 'error').length;
  const failingPairs = pairs.filter((pair) => pairStatus(pair) !== 'pass');
  // Counts derive from the data, never literals: contracts are the distinct
  // contract ids behind the pairs; chart tallies come from the report.
  const contractCount = new Set(
    pairs.map((pair) => pair.contractId)).size;
  const chartReports = chart ? [chart.light, chart.dark] : [];
  const chartWarnings = chartReports.reduce(
    (sum, r) => sum + r.warnings.length, 0);
  const chartFailing = chartReports.filter(
    (r) => !r.passes &&
      (r.separation.severity === 'fail' || !r.background.passes));
  const harmonyHint =
    HARMONY_OPTIONS.find((o) => o.value === (config.harmony ?? 'analogous'))?.hint ?? '';
  const colorInputValue = /^#[0-9a-fA-F]{6}$/.test(config.seed)
    ? config.seed
    : (built.system ? (stepAt(built.system, mode, 'primary', 9)?.hex ?? '#2563eb') : '#2563eb');
  const modeLabel = MODES.find((m) => m.key === mode)?.label ?? mode;
  const isDark = mode.startsWith('dark');
  const isHc = mode.includes('high-contrast');
  const composeMode = (dark: boolean, hc: boolean): ModeKey =>
    dark ? (hc ? 'dark-high-contrast' : 'dark') : (hc ? 'light-high-contrast' : 'light');

  const pairChipColor = (token: string | undefined, pairMode: string | undefined): string | null => {
    if (!built.system || !token) return null;
    const m = (MODES.some((x) => x.key === pairMode) ? pairMode : mode) as ModeKey;
    const onMatch = token.match(/^on\.(\w+)\.(\d+)$/);
    if (onMatch) {
      return stepAt(built.system, m, onMatch[1] as FamilyName, Number(onMatch[2]))?.onHex ?? null;
    }
    const match = token.match(/^(\w+)\.(\d+)$/);
    if (!match) return null;
    return stepAt(built.system, m, match[1] as FamilyName, Number(match[2]))?.hex ?? null;
  };

  const brandRamp = built.system
    ? [3, 6, 9, 11].map((s) => stepAt(built.system!, mode, 'primary', s)?.hex ?? 'var(--primary-solid)')
    : ['var(--primary-bg)', 'var(--primary-border)', 'var(--primary-solid)', 'var(--primary-text)'];
  const liveRamp = built.system
    ? Array.from({ length: 12 }, (_, i) => stepAt(built.system!, mode, 'primary', i + 1)?.hex)
    : [];
  const liveSolids: FamilyName[] = ['secondary', 'accent', 'neutral', 'success', 'warning', 'danger', 'info'];

  useEffect(() => {
    const el = trayRef.current;
    if (el) setTrayFade(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, [selectedFile?.filename, wrapLines, isDesktop]);

  const totalWarnings = pairCounts.warn + diagnosticWarnings + chartWarnings;
  const verdict = gates
    ? pairCounts.fail > 0 || diagnosticErrors > 0 || chartFailing.length > 0
      ? { kind: 'danger' as const, text: `Not safe to ship — ${[
          pairCounts.fail > 0 ? `${pairCounts.fail} failing pair${pairCounts.fail === 1 ? '' : 's'}` : '',
          diagnosticErrors > 0 ? `${diagnosticErrors} diagnostic error${diagnosticErrors === 1 ? '' : 's'}` : '',
          chartFailing.length > 0
            ? `chart palette failing on ${chartFailing.map((r) => r.mode).join(' and ')} background${chartFailing.length === 1 ? '' : 's'}`
            : '',
        ].filter(Boolean).join(' and ')} to fix.` }
      : totalWarnings > 0
        ? { kind: 'warning' as const, text: `Safe to ship — 0 failing pairs, ${totalWarnings} warning${totalWarnings === 1 ? '' : 's'} to review (${pairCounts.warn} pair, ${diagnosticWarnings} diagnostic, ${chartWarnings} chart).` }
        : { kind: 'success' as const, text: 'Safe to ship — every declared pair passes, chart palette included.' }
    : null;

  const onModeSegmentKeyDown = (event: React.KeyboardEvent) => {
    let next: boolean | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = true;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = false;
    else if (event.key === 'Home') next = false;
    else if (event.key === 'End') next = true;
    if (next === null) return;
    event.preventDefault();
    setMode(composeMode(next, isHc));
    modeOptionRefs.current[next ? 1 : 0]?.focus();
  };

  return (
    <div
      className={`studio${crossfade ? ' mode-crossfade' : ''}`}
      data-mode={DATA_MODE[mode]}
      style={{ ...systemVars(built.system, mode), colorScheme: isDark ? 'dark' : 'light' } as CSSProperties}
    >
      <a className="skip-link" href="#create"
        onClick={(e) => { e.preventDefault(); navigateToSection('create'); }}>Skip to Create</a>
      <header
        className={`studio-header${headerHidden && !isWideHeader ? ' header-hidden' : ''}`}
        onFocus={() => { headerLock.current = true; setHeaderHidden(false); }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) headerLock.current = false; }}
      >
        <div className="header-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              {brandRamp.map((color, i) => (
                <span key={i} style={{ backgroundColor: color }} />
              ))}
            </span>
            <span className="wordmark">Color System Studio</span>
          </div>
          <span className="seed-chip" aria-hidden="true">
            <span className="seed-chip-ramp">
              {[3, 6, 9, 11, 12].map((s) => (
                <span key={s} style={{ backgroundColor: built.system ? stepAt(built.system, mode, 'primary', s)?.hex : undefined }} />
              ))}
            </span>
            <span className="mono">{config.seed}</span>
          </span>
          <nav
            className="section-nav" aria-label="Studio sections" ref={navRef}
            data-fade-left={navFade.left} data-fade-right={navFade.right}
            onScroll={updateNavFade}
          >
            {NAV.map((item) => (
              <a key={item.id} href={`#${item.id}`}
                aria-current={activeSection === item.id ? 'true' : undefined}
                onClick={(e) => { e.preventDefault(); navigateToSection(item.id); }}>
                {item.label}
              </a>
            ))}
          </nav>
          {isWideHeader ? (
            <div className="mode-control">
              <div className="segmented segmented-compact" role="group" aria-label="Mode"
                style={{ '--seg-index': isDark ? 1 : 0, '--seg-count': 2 } as CSSProperties}>
                <span className="segmented-thumb" aria-hidden="true" />
                <button type="button" className="segmented-option" aria-pressed={!isDark}
                  tabIndex={!isDark ? 0 : -1}
                  ref={(el) => { modeOptionRefs.current[0] = el; }}
                  onKeyDown={onModeSegmentKeyDown}
                  onClick={() => setMode(composeMode(false, isHc))}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
                  Light
                </button>
                <button type="button" className="segmented-option" aria-pressed={isDark}
                  tabIndex={isDark ? 0 : -1}
                  ref={(el) => { modeOptionRefs.current[1] = el; }}
                  onKeyDown={onModeSegmentKeyDown}
                  onClick={() => setMode(composeMode(true, isHc))}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" /></svg>
                  Dark
                </button>
              </div>
              <button type="button" className="hc-toggle" aria-pressed={isHc}
                onClick={() => setMode(composeMode(isDark, !isHc))}>
                High contrast
              </button>
            </div>
          ) : (
            <div className="mode-menu-wrap"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setModeMenuOpen(false);
              }}
              onKeyDown={(e) => {
                // Esc works from the trigger too, not only inside the menu.
                if (e.key === 'Escape' && modeMenuOpen) {
                  setModeMenuOpen(false);
                  modeButtonRef.current?.focus();
                  return;
                }
                if (!modeMenuOpen) return;
                const current = modeRowRefs.current.findIndex((el) => el === document.activeElement);
                let next: number | null = null;
                if (e.key === 'ArrowDown') next = current < 0 ? 0 : (current + 1) % MODES.length;
                else if (e.key === 'ArrowUp') next = current < 0 ? MODES.length - 1 : (current - 1 + MODES.length) % MODES.length;
                else if (e.key === 'Home') next = 0;
                else if (e.key === 'End') next = MODES.length - 1;
                if (next !== null) {
                  e.preventDefault();
                  modeRowRefs.current[next]?.focus();
                }
              }}>
              <button type="button" className="btn btn-secondary mode-menu-button"
                ref={modeButtonRef} aria-haspopup="menu" aria-expanded={modeMenuOpen}
                aria-label={`Mode: ${modeLabel}. Change mode`}
                onClick={() => setModeMenuOpen((open) => !open)}>
                {MODE_SHORT[mode]} <ChevronIcon />
              </button>
              {modeMenuOpen && (
                <div className="mode-menu" role="menu" aria-label="Mode">
                  {MODES.map((entry, entryIndex) => (
                    <button key={entry.key} type="button" role="menuitemradio"
                      ref={(el) => { modeRowRefs.current[entryIndex] = el; }}
                      tabIndex={-1}
                      aria-checked={mode === entry.key}
                      className="mode-menu-row"
                      autoFocus={mode === entry.key}
                      onClick={() => {
                        setMode(entry.key);
                        setModeMenuOpen(false);
                        modeButtonRef.current?.focus();
                      }}>
                      <span>{entry.label}</span>
                      {mode === entry.key && <StatusIcon kind="success" size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      <main className="studio-main">
        <div className="intro">
          <p className="eyebrow">Color System Studio</p>
          <h1>One to three brand seeds in. A verified color system out.</h1>
          <p className="intro-lede">
            Set a seed — Add More for secondary/accent brand seeds —
            see the system, check health, export it.
            This page wears your system.
          </p>
        </div>

        {!engineReady && (
          <div className="engine-banner" role="alert">
            <StatusIcon kind="warning" />
            <p>
              <strong>Engine not fully connected yet.</strong>{' '}
              {[
                !engineStatus.core && 'color-system-engine/core (parseColor / formatOklch / simulateCvd)',
                !engineStatus.solver && 'color-system-engine/solver (buildSystem / randomConfig / encode / decode)',
                !engineStatus.validator && 'color-system-engine/validator (validateSystem)',
                !engineStatus.adapters && 'color-system-engine/adapters (adapters)',
              ].filter(Boolean).join(', ')}{' '}
              — these exports are missing, so the affected sections say so
              plainly instead of showing invented colors or scores.
            </p>
          </div>
        )}

        {/* ---------------- Create ---------------- */}
        <section id="create" className="section" aria-labelledby="create-title">
          <SectionHead index="01" name="Create" title="Create — seed and rules"
            lede={<>Lock what you have decided — Randomize and presets keep it.
              Pins (in See) keep one exact step.</>} />

          <div className="create-grid">
            <div className="create-seed field">
              <div className="field-head">
                <label className="field-label" htmlFor="seed-text">Brand seed color</label>
                <LockToggle label="seed color" locked={Boolean(locks.seed)}
                  onToggle={() => toggleLock('seed')} />
              </div>
              <div className="seed-row">
                <input id="seed-color" type="color" aria-label="Pick seed color"
                  value={colorInputValue} disabled={Boolean(locks.seed)}
                  onChange={(e) => {
                    setSeedText(e.target.value);
                    setSeedError('');
                    commitLive({ ...configRef.current, seed: e.target.value });
                  }} />
                <input id="seed-text" type="text" value={seedText}
                  disabled={Boolean(locks.seed)} spellCheck={false} autoComplete="off"
                  aria-describedby={seedError ? 'seed-hint seed-error' : 'seed-hint'}
                  aria-invalid={seedError ? true : undefined}
                  onChange={(e) => setSeedText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') applySeedText(); }} />
                <button type="button" className="btn btn-secondary seed-apply"
                  disabled={Boolean(locks.seed) || !seedDirty}
                  onClick={applySeedText}>
                  Apply seed
                </button>
              </div>
              <p className="field-hint" id="seed-hint">
                Hex or oklch() — primary is solved from this.
                {locks.seed ? ' Locked: unlock to change it.' : ''}
                {!seedDirty && !locks.seed ? ' Apply enables after editing.' : ''}
              </p>
              {seedError && (
                <p className="field-error" id="seed-error" role="alert">
                  <StatusIcon kind="danger" size={14} /> {seedError}
                </p>
              )}
            </div>

            <BrandSeedsPanel
              config={config}
              system={built.system}
              mode={mode}
              seedLocked={Boolean(locks.seed)}
              neutralLocked={Boolean(locks.neutralTemperature)}
              onCommit={(patch, primarySeedText) => {
                if (primarySeedText !== undefined) {
                  setSeedText(primarySeedText);
                  setSeedError('');
                }
                commit({ ...configRef.current, ...patch });
              }}
            />

            <div className="create-rail">
              <div className="live-strip" aria-label="Live palette">
                {built.system ? (
                  <>
                    <div className="live-ramp" aria-hidden="true">
                      {liveRamp.map((hex, i) => (
                        <span key={i} style={{ backgroundColor: hex }} />
                      ))}
                    </div>
                    <div className="live-solids" aria-hidden="true">
                      {liveSolids.map((family) => (
                        <span key={family}
                          style={{ backgroundColor: stepAt(built.system!, mode, family, 9)?.hex }} />
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="empty-state" role="note">{built.error}</p>
                )}
                <p className="caption live-caption">
                  Live in {modeLabel} — tap a step in See to copy it.
                </p>
              </div>
              <div className="mini-sample" aria-hidden="true">
                <p className="mini-sample-title">Live sample</p>
                <p className="mini-sample-body">Your system on a small product surface, updating as you drag.</p>
                <div className="mini-sample-actions">
                  <span className="mini-solid">Get started</span>
                  <span className="mini-outline">View docs</span>
                  <span className="chip chip-success"><StatusIcon kind="success" size={14} />Shipped</span>
                </div>
              </div>
              <p className="caption mini-sample-caption">Live sample — full preview in See</p>
            </div>

            <div className="create-actions">
              <div className="action-row">
                <button type="button" className="btn btn-primary btn-large" onClick={randomize}>
                  Randomize system
                </button>
                <button type="button" className="btn btn-secondary"
                  disabled={past.length === 0 && pendingBase.current === null} onClick={undo}>
                  Undo
                </button>
                <button type="button" className="btn btn-secondary"
                  disabled={future.length === 0} onClick={redo}>
                  Redo
                </button>
                <button type="button" className="btn btn-ghost btn-danger-text"
                  onClick={() => {
                    setSeedText(DEFAULT_CONFIG.seed);
                    setSeedError('');
                    setCreateFeedback('Reset to defaults, pins and locks cleared. Undo restores your system.');
                    commit(DEFAULT_CONFIG);
                  }}>
                  Reset to defaults
                </button>
              </div>
              <p className="field-hint action-hint">
                {past.length === 0 && pendingBase.current === null
                  ? 'Undo becomes available after a change. '
                  : 'Undo is available. '}
                Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z redo. Randomize keeps locked settings.
              </p>
              <p className="feedback" aria-live="polite">{createFeedback}</p>
            </div>

            <div className="create-rules">
              <fieldset className="oklch-fieldset" disabled={Boolean(locks.seed) || !seedOklch}>
                <legend>Fine-tune seed in OKLCH</legend>
                {seedOklch ? (
                  <>
                    <SliderRow id="oklch-l" label="Lightness (L)" min={0} max={1} step={0.001}
                      digits={3} value={seedOklch.l} onChange={(l) => setSeedFromOklch({ l })} />
                    <SliderRow id="oklch-c" label="Chroma (C)" min={0} max={0.4} step={0.001}
                      digits={3} value={seedOklch.c} onChange={(c) => setSeedFromOklch({ c })} />
                    <p className="field-hint">Muted ↔ Colorful</p>
                    <SliderRow id="oklch-h" label="Hue (H)" min={0} max={360} step={0.1}
                      digits={1} value={hueDisplay}
                      describedBy={huePowerless ? 'oklch-h-hint' : undefined}
                      onChange={(h) => setSeedFromOklch({ h })} />
                    {huePowerless && (
                      <p className="field-hint" id="oklch-h-hint">
                        Grey seed — hue is powerless (none), so the slider
                        shows {lastHue !== null
                          ? `your last hue, ${hueDisplay.toFixed(1)}°`
                          : '0° for display only'}.
                        Moving hue, or raising chroma{lastHue !== null
                          ? ', applies that hue' : ''}, gives the seed a hue;
                        lightness alone keeps it grey.
                      </p>
                    )}
                    {locks.seed && <p className="field-hint">Seed is locked — unlock it above to fine-tune.</p>}
                  </>
                ) : (
                  <p className="field-hint">
                    OKLCH sliders need color-system-engine/core parseColor to read the seed;
                    they enable when the engine lands.
                  </p>
                )}
              </fieldset>

              <div className="field">
                <div className="field-head">
                  <span className="field-label" id="harmony-label">Harmony</span>
                  <LockToggle label="harmony" locked={Boolean(locks.harmony)}
                    onToggle={() => toggleLock('harmony')} />
                </div>
                <p className="field-hint">Where secondary and accent hues come from.</p>
                <div className="harmony-grid" role="group" aria-labelledby="harmony-label">
                  {HARMONY_OPTIONS.map((option, optionIndex) => (
                    <button key={option.value} type="button" className="harmony-chip"
                      ref={(el) => { harmonyRefs.current[optionIndex] = el; }}
                      tabIndex={(config.harmony ?? 'analogous') === option.value ? 0 : -1}
                      aria-pressed={(config.harmony ?? 'analogous') === option.value}
                      disabled={Boolean(locks.harmony)}
                      onKeyDown={(e) => {
                        if (locks.harmony) return;
                        const cols = window.innerWidth >= 900 ? 3 : 2;
                        let next: number | null = null;
                        if (e.key === 'ArrowRight') next = Math.min(HARMONY_OPTIONS.length - 1, optionIndex + 1);
                        else if (e.key === 'ArrowLeft') next = Math.max(0, optionIndex - 1);
                        else if (e.key === 'ArrowDown') next = Math.min(HARMONY_OPTIONS.length - 1, optionIndex + cols);
                        else if (e.key === 'ArrowUp') next = Math.max(0, optionIndex - cols);
                        else if (e.key === 'Home') next = 0;
                        else if (e.key === 'End') next = HARMONY_OPTIONS.length - 1;
                        if (next === null || next === optionIndex) return;
                        e.preventDefault();
                        patchConfig({ harmony: HARMONY_OPTIONS[next]!.value });
                        harmonyRefs.current[next]?.focus();
                      }}
                      onClick={() => patchConfig({ harmony: option.value })}>
                      {option.label}
                    </button>
                  ))}
                </div>
                <p className="field-hint harmony-hint">
                  {harmonyHint}
                  {config.familySeeds?.secondary || config.familySeeds?.accent
                    ? ' Explicit brand seeds above override harmony for their role.'
                    : ''}
                  {locks.harmony ? ' Locked: unlock to change harmony.' : ''}
                </p>
              </div>

              <div>
                <Segmented<NeutralTemperature>
                  label="Neutral temperature"
                  value={config.neutralTemperature ?? 'cool'}
                  options={[
                    { value: 'cool', label: 'Cool' },
                    { value: 'warm', label: 'Warm' },
                    { value: 'brand', label: 'Brand-tinted' },
                  ]}
                  disabled={Boolean(locks.neutralTemperature)}
                  trailing={<LockToggle label="neutral temperature"
                    locked={Boolean(locks.neutralTemperature)}
                    onToggle={() => toggleLock('neutralTemperature')} />}
                  onChange={(neutralTemperature) => patchConfig({ neutralTemperature })}
                />
                <p className="field-hint group-hint">
                  The tint of greys and surfaces.
                  {locks.neutralTemperature ? ' Locked: unlock to change it.' : ''}
                </p>
              </div>

              <div className="field">
                <SliderRow id="energy" label="Energy" min={0.4} max={1.5} step={0.01}
                  trailing={<LockToggle label="energy" locked={Boolean(locks.energy)}
                    onToggle={() => toggleLock('energy')} />}
                  digits={2} value={energy} disabled={Boolean(locks.energy)}
                  describedBy="energy-hint"
                  onChange={(value) => commitLive({ ...configRef.current, energy: value })} />
                <div className="slider-ends" aria-hidden="true"><span>Calm</span><span>Vivid</span></div>
                <p className="field-hint" id="energy-hint">
                  How vivid the whole system feels — chroma budget 0.4 (muted)
                  to 1.5 (electric). Contrast contracts hold at every setting.
                  {locks.energy ? ' Locked: unlock to change it.' : ''}
                </p>
              </div>

              <div>
                <Segmented<GamutTarget>
                  label="Gamut target"
                  value={config.gamut ?? 'srgb'}
                  options={[
                    { value: 'srgb', label: 'sRGB' },
                    { value: 'display-p3', label: 'Display P3' },
                  ]}
                  onChange={(gamut) => patchConfig({ gamut })}
                />
                <p className="field-hint group-hint">
                  Which screens you author for. sRGB = every screen (safe
                  default); Display P3 = more vivid solids on wide-gamut
                  displays. Badges and fixes aim at this gamut. No lock:
                  gamut is an authoring target, not a kept decision.
                </p>
              </div>
            </div>
          </div>

          <h3 className="subsection-title">Mood presets</h3>
          <p className="section-lede">
            Starting points, not science (heuristic). Each sets seed, harmony,
            temperature and energy; locked settings are kept. Judge the result
            in See and Health, not by the name.
          </p>
          <div className="preset-grid">
            {MOOD_PRESETS.map((preset, i) => (
              <button key={preset.name} type="button" className="preset-card"
                onClick={() => applyPreset(preset)}>
                <span className="preset-ramp" aria-hidden="true">
                  {(presetRamps[i] ?? [preset.config.seed ?? 'var(--primary-solid)']).map((color, j) => (
                    <span key={j} style={{ backgroundColor: color }} />
                  ))}
                </span>
                <span className="preset-name">{preset.name}</span>
                <span className="preset-outcome">{preset.outcome}</span>
              </button>
            ))}
          </div>
        </section>

        {/* ---------------- See ---------------- */}
        <section id="see" className="section" aria-labelledby="see-title">
          <SectionHead index="02" name="See" title="See — the system as a product, then as swatches"
            lede={<>Previewing <strong>{modeLabel}</strong> — change mode in the
              header. Dark and high-contrast are re-authored per hue by the
              solver, not inverted. This whole page is wearing the selected mode.</>} />
          {built.system ? (
            <>
              <ProductPreview />
              <h3 className="subsection-title">
                Palette — {FAMILIES.length} families ×{' '}
                {built.system.modes[mode]?.primary?.length ?? 0} steps
              </h3>
              <p className="section-lede">
                Steps 1–2 backgrounds · 3–5 component surfaces ·{' '}
                {[6, 7, 8].map((step) =>
                  `${step} ${stepAt(built.system!, mode, 'primary', step)?.role ?? 'border'}`,
                ).join(' · ')}{' '}
                · 9–10 solids · 11–12 text. MAIN marks the main colour:
                primary step 9 (≈800, solid). Only step 8 identifies a boundary
                or focus ring; steps 6–7 are decorative. Tap a step to copy
                its hex; pin keeps that exact colour through every future change.
              </p>
              <PaletteGrid system={built.system} mode={mode} pins={config.pins ?? {}}
                gamut={config.gamut ?? 'srgb'}
                onCopyHex={(hex, label) => copy(hex, label, false)}
                onTogglePin={togglePin} />
            </>
          ) : (
            <p className="empty-state" role="note">{built.error}</p>
          )}
        </section>

        {/* ---------------- Health ---------------- */}
        <section id="health" className="section" aria-labelledby="health-title">
          <SectionHead index="03" name="Health" title="Health — gates, not a score"
            lede="Pass / warn / fail over the declared pair graph in every mode, plus the data-viz chart palette — a failing chart is never silent." />
          {validation.error && <p className="empty-state" role="note">{validation.error}</p>}
          {gates && verdict && (
            <>
              <p className="verdict" aria-live="polite" tabIndex={-1} ref={verdictRef}>
                <StatusIcon kind={verdict.kind} size={20} /> {verdict.text}
              </p>
              <p className="caption verdict-sub">
                Pair counts below sum to {pairs.length} declared pairs from{' '}
                {contractCount} contracts across every mode. Diagnostics are
                counted separately
                ({diagnosticWarnings} warning{diagnosticWarnings === 1 ? '' : 's'},{' '}
                {diagnosticErrors} error{diagnosticErrors === 1 ? '' : 's'} beyond
                pair results), chart warnings separately again
                ({chartWarnings} across light and dark backgrounds) — all
                listed below and folded into the verdict above. No health
                score — an unexplained weighting would be marketing, not evidence.
              </p>
              <div className="gate-grid">
                <div className="gate-card">
                  <span className={`gate-icon${pairCounts.pass > 0 ? ' gate-icon-success' : ''}`}><StatusIcon kind="success" /></span>
                  <p className="gate-count">{pairCounts.pass}</p><p className="gate-label">Pairs pass</p>
                </div>
                <div className={`gate-card${pairCounts.warn > 0 ? ' gate-card-warn' : ''}`}>
                  <span className={`gate-icon${pairCounts.warn > 0 ? ' gate-icon-warning' : ''}`}><StatusIcon kind="warning" /></span>
                  <p className="gate-count">{pairCounts.warn}</p><p className="gate-label">Pairs warn</p>
                </div>
                <div className={`gate-card${pairCounts.fail > 0 ? ' gate-card-fail' : ''}`}>
                  <span className={`gate-icon${pairCounts.fail > 0 ? ' gate-icon-danger' : ''}`}><StatusIcon kind="danger" /></span>
                  <p className="gate-count">{pairCounts.fail}</p><p className="gate-label">Pairs fail</p>
                </div>
                <div className="gate-card">
                  <span className="gate-icon"><StatusIcon kind="info" /></span>
                  <p className="gate-count">{pairs.length}</p><p className="gate-label">Declared pairs</p>
                </div>
              </div>
              <p className="caption">
                Disabled-state legibility and decorative borders (steps 6–7)
                warn by design, never fail: WCAG exempts inactive components,
                and only step 8 (strong-border-focus) must identify a
                boundary or focus ring.
              </p>
            </>
          )}

          {validation.result && (
            <>
              <h3 className="subsection-title">Diagnostics</h3>
              {validation.result.diagnostics.length === 0 ? (
                <p className="empty-state empty-state-success">
                  <StatusIcon kind="success" size={16} />
                  <span>
                    <strong>No diagnostics — nothing to fix.</strong> All{' '}
                    {pairs.length} declared pairs from {contractCount}{' '}
                    contracts hold for this config.
                    {chartWarnings > 0
                      ? ` Chart palette warnings (${chartWarnings}) are separate and listed under Data-viz below.`
                      : ' The chart palette below is clean too.'}
                  </span>
                </p>
              ) : (
                <ul className="diagnostic-list">
                  {validation.result.diagnostics.map((diagnostic) => (
                    <li className="diagnostic" key={diagnostic.id}>
                      <div className="diagnostic-head">
                        <StatusIcon kind={diagnostic.severity === 'error' ? 'danger'
                          : diagnostic.severity === 'warning' ? 'warning' : 'info'} />
                        <h4>{diagnostic.title}</h4>
                        <span className="severity-label">{diagnostic.severity}</span>
                      </div>
                      <p className="diagnostic-detail">{diagnostic.detail}</p>
                      {diagnostic.metric !== undefined && diagnostic.threshold !== undefined && (
                        <p className="diagnostic-metric">
                          Measured {diagnostic.metric.toFixed(2)} vs required {diagnostic.threshold.toFixed(2)}
                        </p>
                      )}
                      {diagnostic.fix && (Object.keys(diagnostic.fix.patch).length > 0 ? (
                        <button type="button" className="btn btn-secondary diagnostic-fix"
                          onClick={() => applyFix(diagnostic.fix!.patch)}>
                          Apply fix — {diagnostic.fix.description}
                        </button>
                      ) : (
                        <p className="diagnostic-manual-fix">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3 3.7-3.7Z" /></svg>
                          Manual fix: {diagnostic.fix.description}
                        </p>
                      ))}
                    </li>
                  ))}
                </ul>
              )}

              {failingPairs.length > 0 && (
                <details className="pair-details disclosure">
                  <summary>
                    <span className="disclosure-title">
                      {failingPairs.length} declared pair{failingPairs.length === 1 ? '' : 's'} not passing — metric vs threshold
                    </span>
                    <ChevronIcon />
                  </summary>
                  <ul className="pair-list">
                    {failingPairs.map((pair, index) => {
                      const metric = pairMetric(pair);
                      const threshold = pairThreshold(pair);
                      const fg = pairChipColor(pair.foreground, pair.mode);
                      const bg = pairChipColor(pair.background, pair.mode);
                      const status = pairStatus(pair);
                      return (
                        <li key={`${pair.contractId}-${pair.mode}`}>
                          <span className={`pair-status pair-${status}`}>
                            <StatusIcon kind={status === 'fail' ? 'danger' : 'warning'} size={14} />
                            {status === 'fail' ? 'Fail' : 'Warn'}
                          </span>
                          <span className="pair-chips" aria-hidden="true">
                            <span className="pair-chip" style={{ backgroundColor: fg ?? undefined }} />
                            <span className="pair-chip" style={{ backgroundColor: bg ?? undefined }} />
                          </span>
                          <span className="pair-names">
                            {pair.foreground ?? 'foreground'} on {pair.background ?? 'background'}
                            {pair.mode ? ` (${pair.mode})` : ''}
                            {pair.kind ? ` · ${pair.kind}` : ''}
                            {pair.state ? ` · ${pair.state}` : ''}
                          </span>
                          {metric !== undefined && threshold !== undefined && (
                            <span className="pair-ratio mono">
                              {metric.toFixed(2)}:1 / {threshold.toFixed(2)}:1
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </details>
              )}
            </>
          )}

          <h3 className="subsection-title">Data-viz categorical palette</h3>
          <p className="section-lede">
            Chart series as exported, checked per background: separation
            between series (including under colour-vision simulation) and
            mark contrast on the background. The count shown is the actual
            series count in the report. A palette that does not pass says
            so here, with its warnings — it is never exported silently.
          </p>
          {chart ? (
            <div className="chart-grid">
              <CategoricalCard report={chart.light} />
              <CategoricalCard report={chart.dark} />
            </div>
          ) : (
            <p className="empty-state" role="note">
              <StatusIcon kind="warning" size={14} />
              <span>
                {built.system
                  ? 'The adapters module does not export categoricalReport, so chart separation cannot be verified here. Treat the exported chart palette as unchecked.'
                  : `Chart palette needs a generated system first. ${built.error ?? ''}`}
              </span>
            </p>
          )}

          <h3 className="subsection-title">Color-vision simulation</h3>
          <p className="section-lede">
            Semantic solids (step 9) under protan, deutan and tritan simulation.
            Meaning never rides on colour alone — labels and icons carry it too.
            Tritan simulation is approximate, so simulated values are not printed
            as hex.
          </p>
          {built.system ? (
            <div className="cvd-matrix" role="table" aria-label="Color-vision simulation matrix">
              <div className="cvd-row cvd-head" role="row">
                <span className="cvd-corner" role="columnheader">Solid step 9</span>
                {SEMANTIC_FAMILIES.map((family) => (
                  <span key={family} className="cvd-family-name" role="columnheader">
                    {family.charAt(0).toUpperCase() + family.slice(1)}
                  </span>
                ))}
              </div>
              {CVD_ROWS.map((row) => (
                <div className="cvd-row" role="row" key={row.key}>
                  <span className="cvd-label" role="rowheader">
                    {row.label}
                    {row.sub && <span className="cvd-sublabel">{row.sub}</span>}
                  </span>
                  {SEMANTIC_FAMILIES.map((family) => {
                    const step = stepAt(built.system!, mode, family, 9);
                    if (!step) return <span key={family} className="cvd-cell cvd-unavailable">Unavailable</span>;
                    const color = row.key === 'original' ? step.hex : cvdCssColor(step.oklch, row.key);
                    return (
                      <span key={family} className="cvd-cell-wrap" role="cell">
                        {color
                          ? <span className="cvd-swatch" style={{ backgroundColor: color }} aria-hidden="true" />
                          : <span className="cvd-swatch cvd-unavailable">Unavailable</span>}
                        {row.key === 'original' && <span className="cvd-hex mono">{step.hex}</span>}
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state" role="note">
              CVD simulation needs a generated system first. {built.error}
            </p>
          )}
        </section>

        {/* ---------------- Export ---------------- */}
        <section id="export" className="section" aria-labelledby="export-title">
          <SectionHead index="04" name="Export" title="Export — take the system to your stack"
            lede="Share this exact system, or export it through the adapter your stack actually uses." />

          <h3 className="subsection-title subsection-first">Share this exact system</h3>
          <div className="share-card">
            <div className="field">
              <label className="field-label" htmlFor="reproduce-code">Your reproduce code</label>
              <div className="code-row">
                <input id="reproduce-code" type="text" readOnly value={reproduceCode}
                  aria-describedby="reproduce-code-hint"
                  onFocus={(e) => e.target.select()} />
                <button type="button" className="btn btn-secondary" disabled={!reproduceCode}
                  onClick={() => { setExportFeedback(''); void copy(reproduceCode, 'reproduce code'); }}>
                  Copy code
                </button>
                <button type="button" className="btn btn-secondary" disabled={!reproduceCode}
                  onClick={() => {
                    setExportFeedback('');
                    const url = `${window.location.origin}${window.location.pathname}#${reproduceCode}`;
                    void copy(url, 'share URL');
                  }}>
                  Copy share URL
                </button>
              </div>
              <p className="field-hint" id="reproduce-code-hint">
                {reproduceCode
                  ? 'Anyone can paste this into Apply a reproduce code to get this exact config back. The address bar carries the same code as a share URL.'
                  : 'Your code appears here once color-system-engine/solver encodeConfig is available. Copy enables when a code exists.'}
              </p>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="apply-code">Apply a reproduce code</label>
              <div className="code-row">
                <input id="apply-code" type="text" value={codeInput} spellCheck={false}
                  autoComplete="off"
                  onChange={(e) => setCodeInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') applyCode(); }} />
                <button type="button" className="btn btn-secondary" onClick={applyCode}>
                  Apply code
                </button>
              </div>
              <p className="field-hint">Recreates the exact config the code encodes.</p>
            </div>
          </div>
          <p className="feedback" aria-live="polite">{copyFeedback || exportFeedback}</p>

          <h3 className="subsection-title">Palette image</h3>
          <p className="field-hint">
            One sRGB PNG (2400×1600) for the current mode: all 8 families ×
            12 steps, each shade with its real token name (family-step),
            hex, role, and WCAG 2.2 contrast. The ≈50–1000 numbers are a
            Material-style label mapping only. Display P3 colours convert
            to sRGB in the image.
          </p>
          <button type="button" className="btn btn-secondary"
            disabled={!built.system}
            onClick={() => {
              if (!built.system) return;
              setExportFeedback('');
              downloadPaletteImage(built.system, mode, validation.result
                ? { ...pairCounts, pairs: pairs.length }
                : null)
                .then((filename) => setExportFeedback(`Downloaded ${filename}.`))
                .catch((error: unknown) => setExportFeedback(
                  `Palette image failed: ${errorMessage(error)}`));
            }}>
            Download palette image (PNG)
          </button>

          {!engineStatus.adapters ? (
            <p className="empty-state" role="note">
              The adapters module (color-system-engine/adapters) does not export its adapter
              list yet, so there is nothing honest to download. Export enables
              when the engine lands.
            </p>
          ) : !built.system ? (
            <p className="empty-state" role="note">
              Export needs a generated system first. {built.error}
            </p>
          ) : (
            <>
              <div className="field export-picker">
                <span className="field-label" id="adapter-label">Export format</span>
                <p className="field-hint">
                  {adapters.length} adapters. Native formats generate the
                  format itself. Mappings fill another system’s names from
                  our solved roles — labelled, never claimed as generation.
                  The data-viz adapter carries the chart report from Health,
                  warnings included.
                </p>
                {isDesktop ? (
                  <div role="radiogroup" aria-labelledby="adapter-label">
                    {(['native', 'mapping'] as const).map((group) => (
                      <div key={group} className="adapter-group">
                        <p className="adapter-group-title">
                          {group === 'native' ? 'Native formats' : 'Naming mappings'}
                        </p>
                        <div className="adapter-grid">
                          {adapters.filter((a) => adapterGroup(a.id) === group).map((adapter) => (
                            <label key={adapter.id} className="adapter-card">
                              <input type="radio" name="adapter" value={adapter.id}
                                checked={selectedAdapter?.id === adapter.id}
                                onChange={() => { setAdapterId(adapter.id); setExportFilename(''); }} />
                              <span className="adapter-name">{adapter.label}</span>
                              <span className="adapter-kind">
                                {group === 'native' ? 'Native format' : 'Naming mapping'}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <select id="adapter-select" aria-labelledby="adapter-label"
                    value={selectedAdapter?.id ?? ''}
                    onChange={(e) => { setAdapterId(e.target.value); setExportFilename(''); }}>
                    <optgroup label="Native formats">
                      {adapters.filter((a) => adapterGroup(a.id) === 'native').map((adapter) => (
                        <option key={adapter.id} value={adapter.id}>{adapter.label}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Naming mappings">
                      {adapters.filter((a) => adapterGroup(a.id) === 'mapping').map((adapter) => (
                        <option key={adapter.id} value={adapter.id}>{adapter.label}</option>
                      ))}
                    </optgroup>
                  </select>
                )}
              </div>

              {selectedAdapter && (
                <p className="caption honesty-caption">
                  <strong>{honestyCaption(selectedAdapter).kind}</strong>{' '}
                  {honestyCaption(selectedAdapter).text}
                </p>
              )}
              {exportFiles.error && (
                <p className="empty-state" role="alert">{exportFiles.error}</p>
              )}

              {exportFiles.files.length > 0 && (
                <>
                  <ul className="file-list">
                    {exportFiles.files.map((file) => (
                      <li key={file.filename}
                        className={selectedFile?.filename === file.filename
                          ? 'file-row file-row-selected' : 'file-row'}>
                        <button type="button" className="file-name"
                          aria-pressed={selectedFile?.filename === file.filename}
                          onClick={() => setExportFilename(file.filename)}>
                          {file.filename}
                        </button>
                        <span className="file-size">
                          {new Blob([file.content]).size.toLocaleString()} bytes
                        </span>
                        <span className="file-actions">
                          <button type="button" className="btn btn-secondary"
                            onClick={() => { setExportFeedback(''); void copy(file.content, file.filename); }}>
                            Copy
                          </button>
                          <button type="button" className="btn btn-secondary"
                            onClick={() => downloadFile(file.filename, file.content, file.mime)}>
                            Download
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>

                  {selectedFile && (
                    <div className="code-tray">
                      <div className="code-tray-head">
                        <span className="code-tray-name mono" id="export-preview-label">
                          {selectedFile.filename}
                        </span>
                        <span className="file-size">
                          {new Blob([selectedFile.content]).size.toLocaleString()} bytes
                        </span>
                        <button type="button" className="wrap-toggle" aria-pressed={wrapLines}
                          onClick={() => setWrapLines((w) => !w)}>
                          Wrap lines
                        </button>
                      </div>
                      <pre ref={trayRef}
                        className={`export-preview${wrapLines ? ' export-preview-wrap' : ''}${trayFade && !wrapLines ? ' export-preview-fade' : ''}`}
                        tabIndex={0} aria-labelledby="export-preview-label"
                        onScroll={(e) => {
                          const el = e.currentTarget;
                          setTrayFade(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
                        }}>
                        {selectedFile.content}
                      </pre>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </section>

        {/* ---------------- Understand ---------------- */}
        <section id="understand" className="section" aria-labelledby="understand-title">
          <SectionHead index="05" name="Understand" title="Understand — why the system is built this way"
            lede="The reasoning, labelled by confidence. Open only the group you came for." />
          <Understand />
        </section>

        <footer className="studio-footer">
          <div className="footer-brand">
            <span className="brand-mark" aria-hidden="true">
              {brandRamp.map((color, i) => (
                <span key={i} style={{ backgroundColor: color }} />
              ))}
            </span>
            <span>
              <span className="wordmark">Color System Studio</span>
              <span className="caption footer-caption">One seed in, a verified color system out.</span>
            </span>
          </div>
          <div className="footer-actions">
            <a className="btn btn-secondary" href="#export"
              onClick={(e) => { e.preventDefault(); navigateToSection('export'); }}>
              Share this system ↑
            </a>
            <a className="btn btn-ghost" href="#create"
              onClick={(e) => { e.preventDefault(); navigateToSection('create'); }}>
              Back to top
            </a>
          </div>
          <p className="caption footer-standards">
            WCAG 2.2 is the contrast gate. Full standards status in Understand.
          </p>
        </footer>
      </main>
    </div>
  );
}
