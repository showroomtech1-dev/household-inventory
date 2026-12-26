/**
 * The key that stops "Tomatoes", "tomato" and " TOMATO " becoming three catalogue items.
 * It is only compared, never shown, so clipping a word that isn't a plural is harmless.
 */
export function normaliseName(name: string): string {
  const clean = name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  if (clean.length < 4) return clean || name.trim().toLowerCase();
  if (clean.endsWith("oes")) return clean.slice(0, -2);
  if (clean.endsWith("ies")) return `${clean.slice(0, -3)}y`;
  return clean.endsWith("s") && !clean.endsWith("ss") ? clean.slice(0, -1) : clean;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "Rice, Salt and 3 more" */
export function listNames(names: string[], show = 3): string {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length <= show) return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `${names.slice(0, show).join(", ")} and ${names.length - show} more`;
}
