/** Every AI feature. The id is its key in the usage log and in per-feature model choices. Mirrored in client/src/types/ai.types.ts. */
export const AI_FEATURES = ["meal_draft", "list_draft", "receipt_draft", "unit_hint"] as const;
export type AiFeature = (typeof AI_FEATURES)[number];

/** platform: the keys of whoever runs HomeStock, shared by everyone. own: a person's own keys. */
export type AiKeyScope = "platform" | "own";
export const MAX_FAVORITE_MODELS = 8;
export const MAX_BACKUPS = 4;
export const MAX_KEYS = 20;
export const MAX_GRANT = 100_000_000;
