import type { AiProvider, AiProviderId, AiProviderResolver } from "./aiProvider";
import { anthropicProvider } from "./anthropicProvider";
import { geminiProvider } from "./geminiProvider";
import { ollamaProvider } from "./ollamaProvider";
import { openaiProvider } from "./openaiProvider";

/** A new vendor is one adapter file and one line here. */
const providers: Record<AiProviderId, AiProvider> = { anthropic: anthropicProvider, openai: openaiProvider, gemini: geminiProvider, ollama: ollamaProvider };

export const providerFor: AiProviderResolver = (id) => providers[id];
