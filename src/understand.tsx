// Understand section (spec §6): after Export, four disclosure groups,
// neutral confidence badges, comparison table -> stacked cards on phone.
import { useEffect, useState } from 'react';
import { BIG_SYSTEMS, DECISION_STEPS, LAWS, STANDARDS, type Confidence } from './content';
import { parseHash } from './deep-link';
import { ChevronIcon } from './ui';

function ConfidenceBadge({ confidence }: { confidence: Confidence }) {
  return (
    <span className="confidence">
      <span className={`confidence-dot confidence-dot-${confidence}`} aria-hidden="true" />
      {confidence}
    </span>
  );
}

const GROUPS = [
  { id: 'understand-laws', title: '11 laws, each labeled by confidence', meta: '11 laws' },
  { id: 'understand-systems', title: 'How the big systems do it — and our stance', meta: '8 systems' },
  { id: 'understand-decisions', title: 'Decision framework', meta: '6 steps' },
  { id: 'understand-standards', title: 'Standards status, stated plainly', meta: '5 standards' },
] as const;

export function Understand() {
  // Open the deep-linked group in the first render: opening it in an
  // effect expanded the document after App's mount scroll, which had
  // clamped to the closed layout's max scroll and landed mid-page.
  const [open, setOpen] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    const id = parseHash(window.location.hash).section;
    return id && GROUPS.some((g) => g.id === id) ? { [id]: true } : {};
  });
  useEffect(() => {
    const applyHash = () => {
      const id = parseHash(window.location.hash).section;
      if (id && GROUPS.some((g) => g.id === id)) {
        setOpen((prev) => ({ ...prev, [id]: true }));
      }
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, []);
  const groupProps = (id: string) => ({
    id,
    open: Boolean(open[id]),
    onToggle: (event: React.SyntheticEvent<HTMLDetailsElement>) => {
      // Capture now: React nulls currentTarget after dispatch, so reading
      // it inside the deferred updater crashed on a null `.open`.
      const isOpen = event.currentTarget.open;
      setOpen((prev) => ({ ...prev, [id]: isOpen }));
    },
  });

  return (
    <>
      <p className="section-lede understand-lede">
        <strong>Law</strong> = normative standard or physical fact.{' '}
        <strong>Measured</strong> = empirical result with a method.{' '}
        <strong>Heuristic</strong> = convention that works in practice, not
        science. Nothing here dresses a heuristic up as a law.
      </p>

      <details className="disclosure" {...groupProps('understand-laws')}>
        <summary>
          <span className="disclosure-title">{GROUPS[0].title}</span>
          <span className="disclosure-meta">{GROUPS[0].meta}</span>
          <ChevronIcon />
        </summary>
        <ol className="law-list">
          {LAWS.map((law, index) => (
            <li className="law-row" key={law.title}>
              <div className="law-head">
                <span className="law-number">{index + 1}</span>
                <h4>{law.title}</h4>
                <ConfidenceBadge confidence={law.confidence} />
              </div>
              <p>{law.body}</p>
              <p className="law-implication">
                <strong>In this studio:</strong> {law.implication}
              </p>
            </li>
          ))}
        </ol>
      </details>

      <details className="disclosure" {...groupProps('understand-systems')}>
        <summary>
          <span className="disclosure-title">{GROUPS[1].title}</span>
          <span className="disclosure-meta">{GROUPS[1].meta}</span>
          <ChevronIcon />
        </summary>
        <p className="section-lede">
          Apple, Microsoft, Meta, GitHub, and Atlassian will not adopt a palette
          generator because it is good; each runs its own system. The honest
          claim is compatibility through adapters plus proof, never “they will
          follow this.”
        </p>
        <div className="table-wrap compare-table-wrap">
          <table className="compare-table">
            <caption className="visually-hidden">Big color systems compared, with this engine’s adapter stance</caption>
            <thead>
              <tr><th scope="col">System</th><th scope="col">Model</th><th scope="col">Modes</th><th scope="col">Our stance</th></tr>
            </thead>
            <tbody>
              {BIG_SYSTEMS.map((row) => (
                <tr key={row.name}>
                  <th scope="row">{row.name}</th>
                  <td>{row.model}</td>
                  <td>{row.modes}</td>
                  <td>{row.stance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="compare-cards">
          {BIG_SYSTEMS.map((row) => (
            <article className="compare-card" key={row.name}>
              <h4>{row.name}</h4>
              <p className="compare-meta">{row.model} · {row.modes}</p>
              <p><strong>Our stance:</strong> {row.stance}</p>
            </article>
          ))}
        </div>
      </details>

      <details className="disclosure" {...groupProps('understand-decisions')}>
        <summary>
          <span className="disclosure-title">{GROUPS[2].title}</span>
          <span className="disclosure-meta">{GROUPS[2].meta}</span>
          <ChevronIcon />
        </summary>
        <ol className="decision-list">
          {DECISION_STEPS.map((step, index) => (
            <li key={step.title}>
              <h4>Step {index + 1} — {step.title}</h4>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </details>

      <details className="disclosure" {...groupProps('understand-standards')}>
        <summary>
          <span className="disclosure-title">{GROUPS[3].title}</span>
          <span className="disclosure-meta">{GROUPS[3].meta}</span>
          <ChevronIcon />
        </summary>
        <div className="standards-list">
          {STANDARDS.map((standard) => (
            <article className="standard-row" key={standard.name}>
              <div className="standard-head">
                <h4>{standard.name}</h4>
                <p className="standard-status">{standard.status}</p>
              </div>
              <p>{standard.body}</p>
            </article>
          ))}
        </div>
      </details>
    </>
  );
}
