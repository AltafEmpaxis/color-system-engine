// Shared studio controls (design spec §1.6/§3.4/§3.5/§8):
// segmented = raised gliding thumb, chips = tint selection, lock = quiet
// icon-only pill until pressed. One signal per state (D-32).
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';

export function Segmented<T extends string>(props: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
  trailing?: React.ReactNode;
}) {
  const id = `seg-${props.label.replace(/\W+/g, '-')}`;
  const index = Math.max(0, props.options.findIndex((o) => o.value === props.value));
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // Roving tabindex + arrow keys (radio-group pattern): one tab stop,
  // arrows/Home/End move focus and select.
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (props.disabled) return;
    const last = props.options.length - 1;
    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next === null) return;
    event.preventDefault();
    props.onChange(props.options[next]!.value);
    optionRefs.current[next]?.focus();
  };
  return (
    <div className="field">
      <div className="field-head">
        <span className="field-label" id={id}>{props.label}</span>
        {props.trailing}
      </div>
      <div
        className="segmented"
        role="group"
        aria-labelledby={id}
        aria-disabled={props.disabled || undefined}
        style={{ '--seg-index': index, '--seg-count': props.options.length } as CSSProperties}
      >
        <span className="segmented-thumb" aria-hidden="true" />
        {props.options.map((option, optionIndex) => (
          <button
            key={option.value}
            type="button"
            ref={(el) => { optionRefs.current[optionIndex] = el; }}
            className="segmented-option"
            aria-pressed={props.value === option.value}
            tabIndex={optionIndex === index ? 0 : -1}
            disabled={props.disabled}
            onKeyDown={onKeyDown}
            onClick={() => props.onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function LockToggle(props: {
  label: string;
  locked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="lock-toggle"
      aria-pressed={props.locked}
      aria-label={`${props.locked ? 'Unlock' : 'Lock'} ${props.label}`}
      title="Lock — Randomize and presets keep this"
      onClick={props.onToggle}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
        <rect x="4" y="11" width="16" height="10" rx="2" />
        {props.locked
          ? <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          : <path d="M8 11V7a4 4 0 0 1 7.8-1.3" />}
      </svg>
      {props.locked ? <span>Locked</span> : null}
    </button>
  );
}

export type StatusKind = 'success' | 'warning' | 'danger' | 'info';

/** Icon + label, never color alone (D-16 / D-21.1). */
export function StatusIcon({ kind, size = 16 }: { kind: StatusKind; size?: number }) {
  const paths: Record<StatusKind, React.ReactNode> = {
    success: <path d="M4 12.5 9.5 18 20 6.5" />,
    warning: (
      <>
        <path d="M12 4 2.5 20h19L12 4Z" />
        <path d="M12 10v4.5" />
        <circle cx="12" cy="17.2" r="0.4" fill="currentColor" />
      </>
    ),
    danger: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8.5 8.5 7 7M15.5 8.5l-7 7" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5.5" />
        <circle cx="12" cy="7.8" r="0.4" fill="currentColor" />
      </>
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false" className={`status-icon status-icon-${kind}`}>
      {paths[kind]}
    </svg>
  );
}

export function ChevronIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/** Clipboard with honest feedback; falls back when the async API is blocked. */
export function useCopy(): {
  copy: (text: string, what: string, announce?: boolean) => Promise<boolean>;
  feedback: string;
  clearFeedback: () => void;
} {
  const [feedback, setFeedback] = useState('');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const clearFeedback = useCallback(() => {
    window.clearTimeout(timer.current);
    setFeedback('');
  }, []);
  // Resolves true only when the clipboard actually accepted the text, so
  // callers never claim "Copied" on failure (QA blocker 9).
  const copy = useCallback((text: string, what: string, announce = true): Promise<boolean> => {
    const say = (message: string) => {
      if (!announce) return;
      setFeedback(message);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setFeedback(''), 4000);
    };
    const fallback = (): boolean => {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      document.body.removeChild(area);
      say(ok ? `Copied ${what}.` : `Copy failed — select and copy ${what} manually.`);
      return ok;
    };
    if (navigator.clipboard?.writeText) {
      return navigator.clipboard.writeText(text).then(
        () => { say(`Copied ${what}.`); return true; },
        () => fallback(),
      );
    }
    return Promise.resolve(fallback());
  }, []);
  return { copy, feedback, clearFeedback };
}

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime || 'text/plain' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
