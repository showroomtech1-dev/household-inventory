/** The fields that really changed, as before/after snapshots for the correction log. Null when nothing did. */
export function diff<T extends object>(current: T, next: Partial<T>): { before: Partial<T>; after: Partial<T> } | null {
  const before: Partial<T> = {};
  const after: Partial<T> = {};
  for (const key of Object.keys(next) as (keyof T)[]) {
    if (next[key] === undefined || next[key] === current[key]) continue;
    before[key] = current[key];
    after[key] = next[key];
  }
  return Object.keys(after).length ? { before, after } : null;
}
