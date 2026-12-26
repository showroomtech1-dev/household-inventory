import OpenAI from "openai";
import { type AiGenerateRequest, type AiGenerateResult, type AiImage, type AiModelInfo, type AiProvider, AiProviderError, LIST_TIMEOUT_MS, toProviderError } from "./aiProvider";
import { modelTier } from "./modelTiers";

const clientFor = (apiKey: string, timeout: number) => new OpenAI({ apiKey, organization: null, project: null, timeout, maxRetries: 1 });
const normalise = (err: unknown) => toProviderError(err, err instanceof OpenAI.APIError ? err.status : undefined);

const TEXT_CHAT = /^(gpt-|o\d|chatgpt-)/;
const OTHER_KINDS = /(audio|realtime|tts|transcribe|image|embedding|instruct|search|moderation)/;

const filePart = ({ mimeType, data }: AiImage): OpenAI.ChatCompletionContentPart => {
  const url = `data:${mimeType};base64,${data}`;
  return mimeType === "application/pdf" ? { type: "file", file: { filename: "receipt.pdf", file_data: url } } : { type: "image_url", image_url: { url } };
};

export const openaiProvider: AiProvider = {
  id: "openai",
  async generate(apiKey: string, r: AiGenerateRequest): Promise<AiGenerateResult> {
    try {
      const reply = await clientFor(apiKey, r.timeoutMs).chat.completions.create({
        model: r.model,
        max_completion_tokens: r.maxOutputTokens,
        messages: [
          { role: "system", content: r.system },
          { role: "user", content: [...r.images.map(filePart), { type: "text", text: r.prompt }] },
        ],
        response_format: { type: "json_schema", json_schema: { name: r.schemaName, schema: r.jsonSchema, strict: true } },
      });
      const choice = reply.choices[0];
      if (choice?.finish_reason === "content_filter" || choice?.message.refusal) throw new AiProviderError("refused", choice.message.refusal ?? "content_filter");
      if (choice?.finish_reason === "length") throw new AiProviderError("truncated", "length");
      return { text: choice?.message.content ?? "", inputTokens: reply.usage?.prompt_tokens ?? 0, outputTokens: reply.usage?.completion_tokens ?? 0 };
    } catch (err) {
      throw normalise(err);
    }
  },
  async listModels(apiKey: string): Promise<AiModelInfo[]> {
    try {
      const models: { id: string; created: number }[] = [];
      for await (const m of clientFor(apiKey, LIST_TIMEOUT_MS).models.list()) if (TEXT_CHAT.test(m.id) && !OTHER_KINDS.test(m.id)) models.push(m);
      return models.sort((a, b) => b.created - a.created).map(({ id }) => ({ id, label: id, tier: modelTier("openai", id) }));
    } catch (err) {
      throw normalise(err);
    }
  },
};
