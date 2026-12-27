// See section: de-narrated Acme preview (raised frame) + palette ramp
// strips with one inspector row per family (spec §4.2/§4.3).
import { useRef, useState } from 'react';
import {
  FAMILIES,
  formatOklchSafe,
  gamutLabel,
  type ColorSystem,
  type FamilyName,
  type GamutTarget,
  type ModeKey,
  type StepColor,
} from './engine';
import { ChevronIcon, StatusIcon, type StatusKind } from './ui';

const NAV_ITEMS = ['Overview', 'Projects', 'Reports', 'Settings'] as const;

const NAV_COPY: Record<string, string> = {
  Overview: 'Your workspace at a glance — projects, revenue and tickets, updated just now.',
  Projects: 'Every project in flight, with owners and status at a glance.',
  Reports: 'Weekly summaries of usage, revenue and support load.',
  Settings: 'Workspace preferences, members and billing in one place.',
};

const KPIS = [
  { label: 'Active users', value: '12,480', delta: '▲ +4.2% this week' },
  { label: 'Revenue', value: '$48,210', delta: '▲ +1.8% this week' },
  { label: 'Open tickets', value: '37', delta: '▼ −6 since Monday' },
] as const;

const ROWS: { name: string; owner: string; status: StatusKind; label: string }[] = [
  { name: 'Checkout redesign', owner: 'Design', status: 'success', label: 'Shipped' },
  { name: 'Billing migration', owner: 'Platform', status: 'warning', label: 'At risk' },
  { name: 'Mobile release 2.4', owner: 'Mobile', status: 'danger', label: 'Blocked' },
  { name: 'Docs refresh', owner: 'DevRel', status: 'info', label: 'In review' },
];

const ALERTS: { kind: StatusKind; title: string; body: string }[] = [
  { kind: 'danger', title: 'Danger — payment failed', body: 'The card on file was declined. Update billing to keep the workspace active.' },
  { kind: 'warning', title: 'Warning — usage near limit', body: 'You have used 92% of this month’s build minutes.' },
  { kind: 'success', title: 'Success — deploy finished', body: 'Version 1.4.2 is live in production.' },
  { kind: 'info', title: 'Info — scheduled maintenance', body: 'Sunday 02:00–03:00 UTC. No action needed.' },
];

export function ProductPreview() {
  const [nav, setNav] = useState<string>('Overview');
  const [actionFeedback, setActionFeedback] = useState('');
  return (
    <>
      <div className="preview" aria-label="Live product preview using generated roles">
        <div className="preview-sidebar">
          <p className="preview-brand">Acme Console</p>
          <nav aria-label="Preview navigation">
            {NAV_ITEMS.map((item) => (
              <button key={item} type="button" className="preview-nav-item"
                aria-current={nav === item ? 'page' : undefined}
                onClick={() => setNav(item)}>
                {item}
              </button>
            ))}
          </nav>
        </div>
        <div className="preview-main">
          <div className="preview-hero">
            <h3>{nav}</h3>
            <p>{NAV_COPY[nav]}</p>
            <div className="preview-actions">
              <button type="button" className="btn btn-primary"
                onClick={() => setActionFeedback('Workspace created.')}>
                Get started
              </button>
              <button type="button" className="btn btn-secondary"
                onClick={() => {
                  document.getElementById('understand')
                    ?.scrollIntoView({ behavior: 'smooth' });
                  setActionFeedback('Docs are the Understand section below.');
                }}>
                View docs
              </button>
              <button type="button" className="btn btn-ghost"
                onClick={() => setActionFeedback('Dismissed.')}>
                Dismiss
              </button>
            </div>
            <p className="preview-feedback" aria-live="polite">{actionFeedback}</p>
          </div>

          <div className="kpi-grid">
            {KPIS.map((kpi) => (
              <div className="kpi-card" key={kpi.label}>
                <p className="kpi-label">{kpi.label}</p>
                <p className="kpi-value">{kpi.value}</p>
                <p className="kpi-delta">{kpi.delta}</p>
              </div>
            ))}
          </div>

          <div className="table-wrap preview-table-wrap">
            <table className="preview-table">
              <caption className="visually-hidden">Projects and their status (icon + label + color)</caption>
              <thead>
                <tr><th scope="col">Project</th><th scope="col">Owner</th><th scope="col">Status</th></tr>
              </thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    <td>{row.owner}</td>
                    <td>
                      <span className={`chip chip-${row.status}`}>
                        <StatusIcon kind={row.status} size={14} />{row.label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="preview-project-rows" aria-label="Projects and their status">
            {ROWS.map((row) => (
              <li key={row.name}>
                <span className="preview-project-main">
                  <span className="preview-project-name">{row.name}</span>
                  <span className="preview-project-owner">{row.owner}</span>
                </span>
                <span className={`chip chip-${row.status}`}>
                  <StatusIcon kind={row.status} size={14} />{row.label}
                </span>
              </li>
            ))}
          </ul>

          <div className="alert-stack">
            {ALERTS.map((alert) => (
              <div className={`alert alert-${alert.kind}`} key={alert.kind} role="note">
                <StatusIcon kind={alert.kind} />
                <p><strong>{alert.title}.</strong> {alert.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="caption">A sample product wearing the generated roles — sidebar, actions, KPIs, table and alerts all retheme with seed and mode.</p>
      <details className="roles-map">
        <summary>How the roles map <ChevronIcon /></summary>
        <p>
          Sidebar: neutral steps 2–3, selected item primary step 3 with primary
          step 11 text. Hero: neutral step 1 surface, body text neutral step 11,
          headings step 12 — the pair the validator guarantees at 4.5:1 or
          better on steps 1–5. Solid action: primary step 9, hover step 10.
          Outline action: primary step 8 border, step 11 text. Ghost action:
          primary step 11 text on transparent.
        </p>
      </details>
    </>
  );
}

const FAMILY_JOBS: Record<FamilyName, { name: string; job: string }> = {
  primary: { name: 'Primary', job: 'brand solid and actions' },
  secondary: { name: 'Secondary', job: 'supporting brand family' },
  accent: { name: 'Accent', job: 'highlights and emphasis' },
  neutral: { name: 'Neutral', job: 'surfaces, borders, text' },
  success: { name: 'Success', job: 'reserved meaning' },
  warning: { name: 'Warning', job: 'reserved meaning' },
  danger: { name: 'Danger', job: 'reserved meaning' },
  info: { name: 'Info', job: 'reserved meaning' },
};

function outsideTarget(step: StepColor, gamut: GamutTarget): boolean {
  return gamut === 'srgb' ? !step.inSrgb : !step.inDisplayP3;
}

function FamilyStrip(props: {
  family: FamilyName;
  steps: StepColor[];
  pins: Record<string, string>;
  gamut: GamutTarget;
  onCopyHex: (hex: string, label: string) => Promise<boolean>;
  onTogglePin: (family: FamilyName, step: number, hex: string) => void;
}) {
  const { family, steps } = props;
  const [selectedStep, setSelectedStep] = useState(9);
  const [copyState, setCopyState] = useState<{ hex: string; ok: boolean } | null>(null);
  const segmentRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = steps.find((s) => s.step === selectedStep) ?? steps[8] ?? steps[0];
  const pinnedCount = steps.filter((s) => `${family}-${s.step}` in props.pins).length;
  if (!selected) return null;
  const selectedPinned = `${family}-${selected.step}` in props.pins;
  // "Copied" is claimed only after the clipboard resolves true (blocker 9).
  const copyStep = (step: StepColor) => {
    setSelectedStep(step.step);
    void props.onCopyHex(step.hex, `${family} step ${step.step} hex ${step.hex}`)
      .then((ok) => {
        setCopyState({ hex: step.hex, ok });
        window.setTimeout(() => setCopyState(null), 4000);
      });
  };
  // Roving tabindex: one tab stop per family strip, arrows move+select.
  const onSegmentKeyDown = (event: React.KeyboardEvent, step: StepColor) => {
    const index = steps.findIndex((s) => s.step === step.step);
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = Math.min(steps.length - 1, index + 1);
    else if (event.key === 'ArrowLeft') next = Math.max(0, index - 1);
    else if (event.key === 'ArrowDown') next = Math.min(steps.length - 1, index + 6);
    else if (event.key === 'ArrowUp') next = Math.max(0, index - 6);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = steps.length - 1;
    if (next === null || next === index) return;
    event.preventDefault();
    setSelectedStep(steps[next]!.step);
    segmentRefs.current[next]?.focus();
  };
  return (
    <section className="palette-family" aria-label={`${FAMILY_JOBS[family].name} — ${FAMILY_JOBS[family].job}`}>
      <div className="family-head">
        <h3>{FAMILY_JOBS[family].name} <span className="family-job">{FAMILY_JOBS[family].job}</span></h3>
        {pinnedCount > 0 && <span className="family-pinned">{pinnedCount} pinned</span>}
      </div>
      <div className="ramp-wrap">
        {[steps.slice(0, 6), steps.slice(6, 12)].map((row, rowIndex) => (
          <div className="ramp-row-group" key={rowIndex}>
            <div className="ramp-strip">
              {row.map((step) => {
                const pinned = `${family}-${step.step}` in props.pins;
                const outside = outsideTarget(step, props.gamut);
                // The one main colour: primary step 9, role solid.
                // The MAIN word is the identity, never colour alone.
                const isMain = family === 'primary' && step.step === 9;
                return (
                  <button
                    key={step.step}
                    type="button"
                    ref={(el) => { segmentRefs.current[step.step - 1] = el; }}
                    tabIndex={selected.step === step.step ? 0 : -1}
                    className={`ramp-segment ramp-segment-${step.step}${isMain ? ' ramp-segment-main' : ''}`}
                    style={{ backgroundColor: step.hex }}
                    aria-current={selected.step === step.step ? 'true' : undefined}
                    aria-label={`${FAMILY_JOBS[family].name} step ${step.step}, ${step.role}, ${step.hex}${isMain ? ', main colour' : ''}${outside ? `, outside ${props.gamut === 'srgb' ? 'sRGB' : 'Display P3'} target` : ''}. Activate to copy hex.`}
                    onFocus={() => setSelectedStep(step.step)}
                    onKeyDown={(event) => onSegmentKeyDown(event, step)}
                    onClick={() => copyStep(step)}
                  >
                    {isMain && (
                      <span className="main-badge" aria-hidden="true">MAIN</span>
                    )}
                    {pinned && <span className="pin-dot" aria-hidden="true" />}
                    {outside && <span className="gamut-marker" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            <div className="ramp-numbers" aria-hidden="true">
              {row.map((step) => (
                <span key={step.step} className={selected.step === step.step ? 'ramp-number ramp-number-selected' : 'ramp-number'}>
                  {step.step}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="inspector">
        <span className="inspector-chip" style={{ backgroundColor: selected.hex }} aria-hidden="true" />
        <div className="inspector-name">
          <p className="inspector-title">
            Step {selected.step} · {selected.role}
            {family === 'primary' && selected.step === 9
              ? ' · MAIN — main colour (≈800)'
              : ''}
          </p>
          <p className="inspector-job">{FAMILY_JOBS[family].name} — {FAMILY_JOBS[family].job}</p>
        </div>
        <div className="inspector-values">
          <span className="mono">{selected.hex}</span>
          <span className="mono inspector-oklch">{formatOklchSafe(selected.oklch)}</span>
          <span className="inspector-gamut">{gamutLabel(selected)}</span>
        </div>
        <button
          type="button"
          className="pin-toggle"
          aria-pressed={selectedPinned}
          aria-label={selectedPinned
            ? `Pinned — tap to unpin ${family} step ${selected.step}`
            : `Pin exact color ${family} step ${selected.step} at ${selected.hex}`}
          title="Pin keeps that exact color through every future change"
          onClick={() => props.onTogglePin(family, selected.step, selected.hex)}
        >
          {selectedPinned ? 'Pinned' : 'Pin'}
        </button>
        <p className="inspector-feedback" aria-live="polite">
          {copyState
            ? copyState.ok
              ? <><StatusIcon kind="success" size={14} /> Copied {copyState.hex}</>
              : <><StatusIcon kind="danger" size={14} /> Copy failed — {copyState.hex} is shown above, copy it manually</>
            : null}
        </p>
      </div>
    </section>
  );
}

export function PaletteGrid(props: {
  system: ColorSystem;
  mode: ModeKey;
  pins: Record<string, string>;
  gamut: GamutTarget;
  onCopyHex: (hex: string, label: string) => Promise<boolean>;
  onTogglePin: (family: FamilyName, step: number, hex: string) => void;
}) {
  return (
    <div className="palette">
      {FAMILIES.map((family) => (
        <FamilyStrip
          key={family}
          family={family}
          steps={props.system.modes[props.mode]?.[family] ?? []}
          pins={props.pins}
          gamut={props.gamut}
          onCopyHex={props.onCopyHex}
          onTogglePin={props.onTogglePin}
        />
      ))}
    </div>
  );
}
