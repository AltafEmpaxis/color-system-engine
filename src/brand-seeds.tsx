// Brand seeds panel (Create): Add More up to the recommended maximum
// of 3 — primary (main action), secondary (support), accent/tertiary
// (highlight under 10%). Extra seeds are locked familySeeds in the
// solver config, so they flow into See/Health/Export and the share
// code exactly like the primary seed; removing one returns that role
// to harmony derivation. All verdicts and numbers come from
// solver.analyzeBrandSeeds — this file only renders and patches.
import { useMemo, useState } from 'react';
import {
  parseSeed, solver, stepAt,
  type BrandHarmonyKind, type BrandRole, type BrandSeedFix,
  type BrandSeedInput, type ColorSystem, type ModeKey,
  type ProportionSegment, type SystemConfig,
} from './engine';
import { StatusIcon } from './ui';

const ROLES: BrandRole[] = ['primary', 'secondary', 'accent'];
const ROLE_LABELS: Record<BrandRole, string> = {
  primary: 'Primary · main action',
  secondary: 'Secondary · support',
  accent: 'Accent · highlight <10%',
};
const SUGGEST_OPTIONS: { value: BrandHarmonyKind; label: string }[] = [
  { value: 'analogous', label: 'Analogous ±30°' },
  { value: 'complementary', label: 'Complementary 180°' },
  { value: 'triadic', label: 'Triadic 120°' },
];
const SEMANTIC = ['success', 'warning', 'danger', 'info'] as const;

const num = (v: number, digits = 2): string => v.toFixed(digits);

export function BrandSeedsPanel(props: {
  config: SystemConfig;
  system: ColorSystem | null;
  mode: ModeKey;
  seedLocked: boolean;
  neutralLocked: boolean;
  /** Commit a config patch; primarySeedText syncs the seed field. */
  onCommit: (patch: Partial<SystemConfig>, primarySeedText?: string) => void;
}) {
  const { config, system, mode } = props;
  const [suggestKind, setSuggestKind] = useState<BrandHarmonyKind>('analogous');
  const [drafts, setDrafts] = useState<Partial<Record<BrandRole, string>>>({});
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const inputs: BrandSeedInput[] = useMemo(() => {
    const list: BrandSeedInput[] = [{ role: 'primary', color: config.seed }];
    if (config.familySeeds?.secondary) {
      list.push({ role: 'secondary', color: config.familySeeds.secondary });
    }
    if (config.familySeeds?.accent) {
      list.push({ role: 'accent', color: config.familySeeds.accent });
    }
    return list;
  }, [config.seed, config.familySeeds]);

  const analysis = useMemo(() => {
    try {
      return { result: solver.analyzeBrandSeeds(inputs), error: null as string | null };
    } catch (e) {
      return {
        result: null,
        error: e instanceof Error ? e.message : String(e),
      };
    }
  }, [inputs]);

  const max = solver.MAX_RECOMMENDED_BRAND_SEEDS;
  const atMax = inputs.length >= max;
  const nextRole: 'secondary' | 'accent' | null =
    !config.familySeeds?.secondary ? 'secondary'
      : !config.familySeeds?.accent ? 'accent' : null;

  const familySeedsWith = (
    patch: Partial<Record<'secondary' | 'accent', string | undefined>>,
  ): SystemConfig['familySeeds'] => {
    const next: Record<string, string> = { ...(config.familySeeds ?? {}) };
    for (const [role, color] of Object.entries(patch)) {
      if (color === undefined) delete next[role];
      else next[role] = color;
    }
    return next;
  };

  const setRoleColor = (role: BrandRole, color: string) => {
    setError('');
    setFeedback('');
    if (role === 'primary') {
      props.onCommit({ seed: color }, color);
    } else {
      props.onCommit({ familySeeds: familySeedsWith({ [role]: color }) });
    }
  };

  const addMore = () => {
    if (!nextRole || atMax) return;
    try {
      const color = solver.suggestBrandSeed(config.seed, nextRole, suggestKind);
      const patch: Partial<SystemConfig> = {
        familySeeds: familySeedsWith({ [nextRole]: color }),
      };
      // Neutral becomes a low-chroma tinted grey from the primary hue
      // (research verdict), unless the user locked the temperature.
      const setNeutral = !props.neutralLocked
        && config.neutralTemperature !== 'brand';
      if (setNeutral) patch.neutralTemperature = 'brand';
      props.onCommit(patch);
      setFeedback(
        `Added ${nextRole} seed ${color} (${suggestKind} suggestion from ` +
        `primary — edit it below).${setNeutral
          ? ' Neutral set to Brand-tinted: low-chroma grey from the primary hue.'
          : ''}`);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const removeSeed = (role: 'secondary' | 'accent') => {
    props.onCommit({ familySeeds: familySeedsWith({ [role]: undefined }) });
    setFeedback(
      `Removed the ${role} seed — that role is harmony-derived again.`);
  };

  /** Role assignment: moving a seed onto an occupied role swaps them. */
  const assignRole = (from: BrandRole, to: BrandRole) => {
    if (from === to) return;
    const colors = new Map(inputs.map((i) => [i.role, i.color]));
    const fromColor = colors.get(from);
    if (!fromColor) return;
    const toColor = colors.get(to);
    const next = new Map(colors);
    next.set(to, fromColor);
    if (toColor) next.set(from, toColor);
    else next.delete(from);
    const patch: Partial<SystemConfig> = {
      familySeeds: {
        ...(next.has('secondary') ? { secondary: next.get('secondary') } : {}),
        ...(next.has('accent') ? { accent: next.get('accent') } : {}),
      },
    };
    let primaryText: string | undefined;
    if (next.has('primary')) {
      patch.seed = next.get('primary');
      primaryText = next.get('primary');
    }
    props.onCommit(patch, primaryText);
    setFeedback(toColor
      ? `Swapped ${from} and ${to} seeds.`
      : `Moved the ${from} seed to ${to}; ${from} is harmony-derived again.`);
  };

  const applyFix = (fix: BrandSeedFix) => {
    if (!fix.color || !fix.role) return;
    setRoleColor(fix.role, fix.color);
    setFeedback(`Applied: ${fix.description}`);
  };

  const commitDraft = (role: BrandRole) => {
    const draft = drafts[role]?.trim();
    if (!draft) return;
    if (parseSeed(draft) === null) {
      setError(
        `“${draft}” is not a color the engine can parse. ` +
        'Try a hex like #7c3aed or oklch(0.55 0.15 300). Nothing changed.');
      return;
    }
    setDrafts((d) => ({ ...d, [role]: undefined }));
    setRoleColor(role, draft);
  };

  const segmentColor = (segment: ProportionSegment): string => {
    if (system) {
      const hex = stepAt(system, mode, segment.role, segment.step)?.hex;
      if (hex) return hex;
    }
    const seed = analysis.result?.seeds.find((s) => s.role === segment.role);
    return seed?.hex ?? 'var(--surface-well)';
  };

  const proportionBar = (
    title: string, segments: ProportionSegment[], caption: string,
  ) => (
    <div className="proportion">
      <p className="proportion-title">{title}</p>
      <div className="proportion-bar" role="img"
        aria-label={`${title}: ${segments.map((s) => `${s.label} ${s.percent}%`).join(', ')}`}>
        {segments.map((segment) => (
          <span key={segment.key} className="proportion-segment"
            style={{ width: `${segment.percent}%`, backgroundColor: segmentColor(segment) }} />
        ))}
      </div>
      <ul className="proportion-legend">
        {segments.map((segment) => (
          <li key={segment.key}>
            <span className="proportion-swatch" aria-hidden="true"
              style={{ backgroundColor: segmentColor(segment) }} />
            {segment.label} <strong>{segment.percent}%</strong>
          </li>
        ))}
      </ul>
      <p className="field-hint">{caption}</p>
    </div>
  );

  return (
    <div className="create-brand field" aria-labelledby="brand-seeds-title">
      <div className="field-head">
        <span className="field-label" id="brand-seeds-title">
          Brand seeds — {inputs.length} of {max} recommended
        </span>
      </div>
      <p className="field-hint">
        Primary is the main action, secondary supports, accent/tertiary is
        highlight only (under 10% of the surface). Add More locks an extra
        seed for that role; without one, harmony derives it. Semantic
        success/warning/danger/info stay separate — never brand roles.
      </p>

      <ul className="brand-seed-list">
        {inputs.map((input) => {
          const seed = analysis.result?.seeds.find((s) => s.role === input.role);
          const pair = analysis.result?.pairs.find(
            (p) => p.a === 'primary' && p.b === input.role);
          const locked = input.role === 'primary' && props.seedLocked;
          return (
            <li key={input.role} className="brand-seed-row">
              <div className="brand-seed-controls">
                <input type="color" className="brand-seed-color"
                  aria-label={`Pick ${input.role} seed color`}
                  value={seed && /^#[0-9a-f]{6}$/i.test(seed.hex) ? seed.hex : '#000000'}
                  disabled={locked}
                  onChange={(e) => setRoleColor(input.role, e.target.value)} />
                <label className="visually-hidden" htmlFor={`brand-role-${input.role}`}>
                  Role of the {input.role} seed
                </label>
                <select id={`brand-role-${input.role}`} value={input.role}
                  disabled={locked}
                  onChange={(e) => assignRole(input.role, e.target.value as BrandRole)}>
                  {ROLES.map((role) => (
                    <option key={role} value={role}
                      disabled={role === 'primary' && props.seedLocked
                        && input.role !== 'primary'}>
                      {ROLE_LABELS[role]}
                    </option>
                  ))}
                </select>
                {input.role !== 'primary' && (
                  <button type="button" className="btn btn-ghost btn-danger-text brand-seed-remove"
                    onClick={() => removeSeed(input.role as 'secondary' | 'accent')}>
                    Remove
                  </button>
                )}
              </div>
              <div className="brand-seed-text-row">
                <label className="visually-hidden" htmlFor={`brand-text-${input.role}`}>
                  {input.role} seed color value
                </label>
                <input id={`brand-text-${input.role}`} type="text"
                  value={drafts[input.role] ?? input.color}
                  disabled={locked} spellCheck={false} autoComplete="off"
                  onChange={(e) => setDrafts(
                    (d) => ({ ...d, [input.role]: e.target.value }))}
                  onBlur={() => commitDraft(input.role)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitDraft(input.role);
                  }} />
              </div>
              {seed && (
                <p className="brand-seed-measured mono">
                  {seed.hex} · H {seed.hue === null ? 'none (grey)' : `${num(seed.hue, 1)}°`}
                  {' '}· C {num(seed.chroma, 3)} · L {num(seed.lightness, 3)}
                  {' '}· on light {num(seed.contrastOnLight)}:1
                  {' '}· on dark {num(seed.contrastOnDark)}:1
                  {' '}· white label {num(seed.whiteLabelContrast)}:1
                  {' '}· dark label {num(seed.blackLabelContrast)}:1
                  {pair && pair.deltaH !== null
                    ? ` · ΔH vs primary ${num(pair.deltaH, 1)}° (${pair.relation})`
                    : ''}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {atMax ? (
        <p className="brand-max-warning" role="note">
          <StatusIcon kind="warning" size={14} />
          <span>
            {max} brand seeds is the recommended maximum — primary, one
            support, one highlight. A 4th hue would compete for the same
            10% highlight budget and multiply clash pairs, so Add More
            stops here. Demote extra colors to tints or data-viz series.
          </span>
        </p>
      ) : (
        <div className="brand-add-row">
          <label className="field-hint" htmlFor="brand-suggest-kind">
            Suggest next seed by
          </label>
          <select id="brand-suggest-kind" value={suggestKind}
            onChange={(e) => setSuggestKind(e.target.value as BrandHarmonyKind)}>
            {SUGGEST_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <button type="button" className="btn btn-secondary" onClick={addMore}>
            Add More — {nextRole} seed
          </button>
        </div>
      )}
      {error && (
        <p className="field-error" role="alert">
          <StatusIcon kind="danger" size={14} /> {error}
        </p>
      )}
      <p className="feedback" aria-live="polite">{feedback}</p>

      {analysis.error && (
        <p className="field-error" role="alert">
          <StatusIcon kind="danger" size={14} /> {analysis.error}
        </p>
      )}

      {analysis.result && (
        <>
          {analysis.result.issues.length > 0 ? (
            <ul className="brand-issues" aria-label="Brand seed checks">
              {analysis.result.issues.map((issue) => (
                <li key={issue.id}
                  className={`brand-issue brand-issue-${issue.severity}`}>
                  <p className="brand-issue-message">
                    <StatusIcon
                      kind={issue.severity === 'error' ? 'danger' : 'warning'}
                      size={14} />
                    <span>{issue.message}</span>
                  </p>
                  <p className="brand-issue-measured mono">
                    {Object.entries(issue.measured)
                      .map(([key, value]) => `${key}=${value}`).join(' · ')}
                  </p>
                  {issue.suggestions.length > 0 && (
                    <ul className="brand-fixes">
                      {issue.suggestions.map((fix, i) => (
                        <li key={i}>
                          <span>{fix.description}</span>
                          {fix.color && fix.role && (
                            <button type="button" className="btn btn-secondary brand-fix-apply"
                              onClick={() => applyFix(fix)}>
                              <span className="proportion-swatch" aria-hidden="true"
                                style={{ backgroundColor: fix.color }} />
                              Apply {fix.color}
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="brand-clean">
              <StatusIcon kind="success" size={14} />
              <span>
                No hue clash, semantic clash or contrast conflict at the
                measured thresholds below.
              </span>
            </p>
          )}

          {proportionBar(
            '60-30-10 proportion guardrail',
            analysis.result.proportion.classic,
            '60% dominant neutral surface, 30% support, 10% highlight. ' +
            'A guardrail for judging a screen, not a law — measure the ' +
            'real layout, not the palette chips.',
          )}
          {proportionBar(
            'UI reality — 80-15-5',
            analysis.result.proportion.ui,
            'Product UI usually lands nearer 80% neutral, 15% brand, ' +
            '5% accent highlight. If accent passes 10% of a screen, it ' +
            'has stopped being an accent.',
          )}

          <div className="brand-neutral">
            <p className="proportion-title">Neutral from primary</p>
            <p className="field-hint">
              <span className="proportion-swatch" aria-hidden="true"
                style={{ backgroundColor: analysis.result.neutral.lightHex }} />
              <span className="proportion-swatch" aria-hidden="true"
                style={{ backgroundColor: analysis.result.neutral.darkHex }} />
              {analysis.result.neutral.description}
            </p>
            {config.neutralTemperature !== 'brand' && (
              <button type="button" className="btn btn-secondary"
                disabled={props.neutralLocked}
                onClick={() => {
                  props.onCommit({ neutralTemperature: 'brand' });
                  setFeedback('Neutral set to Brand-tinted (grey from the primary hue).');
                }}>
                Use brand-tinted neutral
                {props.neutralLocked ? ' (locked)' : ''}
              </button>
            )}
          </div>

          <div className="brand-semantic">
            <p className="proportion-title">Semantic — separate from brand</p>
            <ul className="proportion-legend">
              {SEMANTIC.map((family) => (
                <li key={family}>
                  <span className="proportion-swatch" aria-hidden="true"
                    style={{
                      backgroundColor: system
                        ? stepAt(system, mode, family, 9)?.hex : undefined,
                    }} />
                  {family}
                </li>
              ))}
            </ul>
            <p className="field-hint">{analysis.result.semanticNote}</p>
          </div>
        </>
      )}

      <details className="disclosure brand-info">
        <summary>
          <span className="disclosure-title">
            Why max 3? Laws, formulas and thresholds
          </span>
          <span className="disclosure-meta">info</span>
        </summary>
        <ul className="brand-info-list">
          <li>
            <strong>Roles (heuristic).</strong> Primary = main action,
            secondary = support, accent/tertiary = highlight under 10%
            of the surface (about 5% in UI). A 4th brand hue has no job
            left: it competes for the highlight budget and every added
            hue adds clash pairs (n seeds → n(n−1)/2 pairs).
          </li>
          <li>
            <strong>Hue distance (formula).</strong>{' '}
            <span className="mono">ΔH = min(|h₁−h₂|, 360−|h₁−h₂|)</span>{' '}
            in OKLCH degrees. Harmony recipes: analogous ±30°,
            complementary 180°, triadic 120°/240°. Recipes propose;
            contrast and semantic zones dispose.
          </li>
          <li>
            <strong>Hue clash (heuristic thresholds).</strong> ΔH ≤ 15°
            and ΔEOK ≤ 0.14 (ΔEOK ≈ 0.02 is one just-noticeable
            difference) reads as one color with a printing error.
            Correction order: shift hue toward ±30°, or reduce chroma,
            or shrink the role’s share, or keep neutral surface
            between the solids — never place clashing solids adjacent.
          </li>
          <li>
            <strong>Semantic zones (reserved).</strong> Danger 27°,
            warning 80°, success 150°, info 217° (OKLCH). A brand seed
            within 15° of an anchor will be read as that meaning; the
            fix moves the brand seed (24° clear), never the anchor.
            Error/warning/info/success are never brand roles.
          </li>
          <li>
            <strong>Contrast (WCAG 2.2 law).</strong>{' '}
            <span className="mono">ratio = (L₁+0.05)/(L₂+0.05)</span>{' '}
            from relative luminance; 4.5:1 normal text, 3:1 large text
            and essential non-text. Measured here on the rendered hex,
            never rounded up. The solved ramp repairs text steps by
            lightness; the seed solid itself must still carry a label.
          </li>
          <li>
            <strong>Proportion (heuristic guardrail).</strong> 60-30-10
            dominant/support/highlight; product UI usually measures
            nearer 80-15-5. Judge the rendered screen’s area, not the
            number of palette chips.
          </li>
          <li>
            <strong>Neutral (heuristic).</strong> A low-chroma tinted
            grey from the primary hue (chroma ≈ 0.02) keeps surfaces
            related to the brand without spending highlight budget.
            Equal-lightness complementary solids (ΔL &lt; 0.08, high
            chroma) vibrate — separate lightness or put neutral
            between them.
          </li>
        </ul>
      </details>
    </div>
  );
}
