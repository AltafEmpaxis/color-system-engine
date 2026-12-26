// Share-hash grammar: `#cse1.<code>` carries the config, an optional
// `@<section>` suffix carries the deep-link target, and a bare
// `#<section>` is a plain deep link. Keeping both in one hash means the
// config writer never overwrites a section link (and vice versa).
export const SECTION_IDS = [
  'create', 'see', 'health', 'export', 'understand',
  'understand-laws', 'understand-systems',
  'understand-decisions', 'understand-standards',
] as const;

export interface ParsedHash {
  /** Reproduce code (`cse1.…`) when the hash carries one. */
  code: string | null;
  /** Known section/group id when the hash targets one. */
  section: string | null;
  /** True when the hash is non-empty but neither code nor known section. */
  unknown: boolean;
}

export function parseHash(hash: string): ParsedHash {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!raw) return { code: null, section: null, unknown: false };
  const at = raw.indexOf('@');
  const head = at === -1 ? raw : raw.slice(0, at);
  const tail = at === -1 ? null : raw.slice(at + 1);
  const isSection = (value: string | null): value is string =>
    value !== null && (SECTION_IDS as readonly string[]).includes(value);
  if (head.startsWith('cse1.')) {
    return {
      code: head,
      section: isSection(tail) ? tail : null,
      unknown: tail !== null && !isSection(tail),
    };
  }
  if (isSection(head) && tail === null) {
    return { code: null, section: head, unknown: false };
  }
  return { code: null, section: null, unknown: true };
}

export function buildHash(code: string, section: string | null): string {
  return section ? `#${code}@${section}` : `#${code}`;
}
