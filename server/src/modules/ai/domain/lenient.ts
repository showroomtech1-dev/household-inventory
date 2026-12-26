import { type ZodError, z } from "zod";

/** Open models get the shape nearly right. These accept the near misses so a usable draft isn't thrown away. */
export const looseText = z.preprocess((v) => (v === null || v === undefined ? "" : Array.isArray(v) ? v.join("\n") : typeof v === "object" ? JSON.stringify(v) : String(v)), z.string());

export const looseList = <T extends z.ZodTypeAny>(item: T) => z.preprocess((v) => (v === null || v === undefined || v === "" ? [] : Array.isArray(v) ? v : [v]), z.array(item));

/** Reads 2, "2", "1,500" and "N1,500.00". Null when there is no usable number: -1 is how the model says "unknown". */
export const looseNumber = z.preprocess((v) => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number.parseFloat(v.replaceAll(",", "").replace(/^[^\d.-]+/, "")) : Number.NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
}, z.number().nullable());

export const looseBoolean = z.preprocess((v) => v === true || /^(true|yes)$/i.test(String(v)), z.boolean());

/** Case, spaces and a plural "s" don't matter. Anything else becomes the fallback. */
export const looseChoice = <T extends string>(values: readonly T[], fallback: T, aliases: Record<string, T> = {}) =>
  z.preprocess(
    (v) => {
      const key = String(v ?? "")
        .trim()
        .toLowerCase();
      const find = (k: string) => aliases[k] ?? values.find((x) => x.toLowerCase() === k);
      return find(key) ?? find(key.replace(/s$/, "")) ?? find(key.replace(/es$/, "")) ?? fallback;
    },
    z.custom<T>((v) => values.includes(v as T)),
  );

/** Cuts at a word, so a trimmed name doesn't end mid-word. */
export function fit(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return (space > max * 0.6 ? cut.slice(0, space) : cut).trim();
}

/** What was wrong, in words the model can act on. */
export function describeRejection(json: unknown, error: ZodError | null): string {
  if (json === undefined || !error) return "it wasn't valid JSON";
  return error.issues
    .slice(0, 6)
    .map((i) => `${i.path.join(".") || "the reply"}: ${i.message}`)
    .join("; ");
}

/** Copes with thinking tags, code fences and words around the JSON. Undefined when there is no object to read. */
export function parseJson(text: string): unknown {
  const clean = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  for (const candidate of [clean, clean.slice(clean.indexOf("{"), clean.lastIndexOf("}") + 1)]) {
    if (!candidate) continue;
    try {
      const value: unknown = JSON.parse(candidate);
      if (value !== null && typeof value === "object") return value;
    } catch {
      // try the next reading
    }
  }
  return undefined;
}
