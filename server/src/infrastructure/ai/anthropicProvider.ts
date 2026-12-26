import Anthropic from "@anthropic-ai/sdk";
import { type AiGenerateRequest, type AiGenerateResult, type AiImage, type AiModelInfo, type AiProvider, AiProviderError, LIST_TIMEOUT_MS, toProviderError } from "./aiProvider";
import { modelTier } from "./modelTiers";

/** The key belongs to whoever is asking, so every call gets its own client. `authToken: null` keeps the server's environment out of it. */
const clientFor = (apiKey: string, timeout: number) => new Anthropic({ apiKey, authToken: null, timeout, maxRetries: 1 });
const normalise = (err: unknown) => toProviderError(err, err instanceof Anthropic.APIError ? err.status : undefined);

const fileBlock = ({ mimeType, data }: AiImage): Anthropic.ImageBlockParam | Anthropic.DocumentBlockParam =>
  mimeType === "application/pdf" ? { type: "document", source: { type: "base64", media_type: mimeType, data } } : { type: "image", source: { type: "base64", media_type: mimeType, data } };

export const anthropicProvider: AiProvider = {
  id: "anthropic",
  async generate(apiKey: string, r: AiGenerateRequest): Promise<AiGenerateResult> {
    try {
      // No `thinking` or `effort`: the owner picks any model, and older ones reject what newer ones take.
      const reply = await clientFor(apiKey, r.timeoutMs).messages.create({
        model: r.model,
        max_tokens: r.maxOutputTokens,
        system: r.system,
        messages: [{ role: "user", content: [...r.images.map(fileBlock), { type: "text", text: r.prompt }] }],
        output_config: { format: { type: "json_schema", schema: r.jsonSchema } },
      });
      if (reply.stop_reason === "refusal") throw new AiProviderError("refused", `refusal: ${reply.stop_details?.category ?? "unspecified"}`);
      if (reply.stop_reason === "max_tokens" || reply.stop_reason === "model_context_window_exceeded") throw new AiProviderError("truncated", reply.stop_reason);
      const { usage } = reply;
      return {
        // A reply that never matched the schema must be thrown away; empty text sends it down the ordinary "ask once more" path.
        text: reply.stop_reason === "schema_enforcement_failed" ? "" : reply.content.map((b) => (b.type === "text" ? b.text : "")).join(""),
        inputTokens: usage.input_tokens + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0),
        outputTokens: usage.output_tokens,
      };
    } catch (err) {
      throw normalise(err);
    }
  },
  async listModels(apiKey: string): Promise<AiModelInfo[]> {
    try {
      const models: AiModelInfo[] = [];
      for await (const m of clientFor(apiKey, LIST_TIMEOUT_MS).models.list({ limit: 100 })) models.push({ id: m.id, label: m.display_name || m.id, tier: modelTier("anthropic", m.id) });
      return models;
    } catch (err) {
      throw normalise(err);
    }
  },
};
