import { Ollama } from "ollama";
import { env } from "../../config/env";
import { type AiGenerateRequest, type AiGenerateResult, type AiModelInfo, type AiProvider, AiProviderError, LIST_TIMEOUT_MS, toProviderError } from "./aiProvider";
import { checkServerAddress, resolvesPublicly } from "./serverAddress";

export const OLLAMA_CLOUD = "https://ollama.com";
const DEFAULT_CONTEXT = 4096;
const MAX_CONTEXT = 32_768;

const statusOf = (err: unknown) => (err as { status_code?: number } | null)?.status_code;
const normalise = (err: unknown) => toProviderError(err, statusOf(err));

/** The SDK has no timeout of its own. Redirects are refused: one could lead somewhere the address check never saw. */
const timedFetch =
  (timeoutMs: number): typeof fetch =>
  (input, init) => {
    const limit = AbortSignal.timeout(timeoutMs);
    return fetch(input, { ...init, redirect: "error", signal: init?.signal ? AbortSignal.any([init.signal, limit]) : limit });
  };

/** The address is checked on every call, not only when it was saved. */
async function addressFor(baseUrl: string | null | undefined): Promise<string> {
  const checked = checkServerAddress(baseUrl || OLLAMA_CLOUD, env.isProduction);
  if (!checked.ok) throw new AiProviderError("invalid_request", checked.message);
  if (env.isProduction && !(await resolvesPublicly(checked.url))) throw new AiProviderError("invalid_request", "The server address resolves to a private network");
  return checked.url;
}

const headersFor = (apiKey: string): Record<string, string> => (apiKey ? { Authorization: `Bearer ${apiKey}` } : {});

/**
 * Ollama keeps about 4096 tokens unless told otherwise and silently drops the START of a longer prompt, which is where the instructions are.
 * Undefined means the default is enough.
 */
export function contextFor(r: Pick<AiGenerateRequest, "system" | "prompt" | "maxOutputTokens">, images: number): number | undefined {
  const needed = (r.system.length + r.prompt.length) / 3 + r.maxOutputTokens + images * 1500;
  return needed <= DEFAULT_CONTEXT ? undefined : Math.min(MAX_CONTEXT, Math.ceil(needed / 1024) * 1024);
}

export const ollamaProvider: AiProvider = {
  id: "ollama",
  async generate(apiKey: string, r: AiGenerateRequest): Promise<AiGenerateResult> {
    try {
      const host = await addressFor(r.baseUrl);
      const images = r.images.filter((i) => i.mimeType !== "application/pdf").map((i) => i.data);
      if (images.length < r.images.length) throw new AiProviderError("invalid_request", "Ollama can't read PDF documents");
      // Not every open model honours `format`, so the schema is written out as well.
      const system = `${r.system}\n\nReply with one JSON object and nothing else: no explanation and no code fences. It must match this JSON Schema:\n${JSON.stringify(r.jsonSchema)}`;
      const reply = await new Ollama({ host, headers: headersFor(apiKey), fetch: timedFetch(r.timeoutMs) }).chat({
        model: r.model,
        stream: false,
        format: r.jsonSchema,
        messages: [
          { role: "system", content: system },
          { role: "user", content: r.prompt, ...(images.length && { images }) },
        ],
        options: { num_predict: r.maxOutputTokens, num_ctx: contextFor({ ...r, system }, images.length) },
      });
      if (reply.done_reason === "length") throw new AiProviderError("truncated", "length");
      return { text: reply.message.content, inputTokens: reply.prompt_eval_count ?? 0, outputTokens: reply.eval_count ?? 0 };
    } catch (err) {
      throw normalise(err);
    }
  },
  async listModels(apiKey: string, baseUrl?: string | null): Promise<AiModelInfo[]> {
    try {
      const host = await addressFor(baseUrl);
      // Ollama Cloud lists its models to anyone, even with a wrong key, so ask it who the key belongs to first.
      if (host === OLLAMA_CLOUD) {
        const me = await timedFetch(LIST_TIMEOUT_MS)(`${host}/api/me`, { method: "POST", headers: headersFor(apiKey) });
        await me.body?.cancel();
        if (!me.ok) throw toProviderError(new Error(`key check answered ${me.status}`), me.status);
      }
      const { models } = await new Ollama({ host, headers: headersFor(apiKey), fetch: timedFetch(LIST_TIMEOUT_MS) }).list();
      return models.map((m) => ({ id: m.model || m.name, label: m.name, tier: null }));
    } catch (err) {
      throw normalise(err);
    }
  },
};
