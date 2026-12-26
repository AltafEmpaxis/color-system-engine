// Pure undo/redo transitions. Every step is computed from plain values
// outside React state updaters: side effects inside an updater run an
// unpredictable number of times (StrictMode double-invokes them), which
// is what made undo/redo land one step off.
export interface HistoryStep<T> {
  past: T[];
  present: T;
  future: T[];
}

const CAP = 100;

/** Record `present` as undoable and move to `next`; redo history clears. */
export function pushStep<T>(past: T[], present: T, next: T): HistoryStep<T> {
  return { past: [...past.slice(-(CAP - 1)), present], present: next, future: [] };
}

/** Step back one entry, or null when there is nothing to undo. */
export function undoStep<T>(past: T[], present: T, future: T[]): HistoryStep<T> | null {
  const previous = past[past.length - 1];
  if (previous === undefined) return null;
  return { past: past.slice(0, -1), present: previous, future: [present, ...future] };
}

/** Step forward one entry, or null when there is nothing to redo. */
export function redoStep<T>(past: T[], present: T, future: T[]): HistoryStep<T> | null {
  const next = future[0];
  if (next === undefined) return null;
  return { past: [...past.slice(-(CAP - 1)), present], present: next, future: future.slice(1) };
}
