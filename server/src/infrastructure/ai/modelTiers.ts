import type { AiModelTier, AiProviderId } from "./aiProvider";

/** Read from the model's name. Advice for the settings screen only: nothing else may depend on it. */
export function modelTier(provider: AiProviderId, model: string): AiModelTier | null {
  const id = model.toLowerCase();
  if (provider === "anthropic") return /haiku/.test(id) ? "fast" : /sonnet/.test(id) ? "balanced" : /opus|fable|mythos/.test(id) ? "capable" : null;
  if (provider === "openai") return /nano|mini/.test(id) ? "fast" : /^(gpt-|o\d)/.test(id) ? "capable" : null;
  if (provider === "gemini") return /flash-lite|flash-8b/.test(id) ? "fast" : /flash/.test(id) ? "balanced" : /pro|ultra/.test(id) ? "capable" : null;
  return null;
}
