import { ApiError, type GenerateContentConfig, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { type AiGenerateRequest, type AiGenerateResult, type AiModelInfo, type AiProvider, AiProviderError, LIST_TIMEOUT_MS, toProviderError } from "./aiProvider";
import { modelTier } from "./modelTiers";

const clientFor = (apiKey: string, timeout: number) => new GoogleGenAI({ apiKey, vertexai: false, httpOptions: { timeout, retryOptions: { attempts: 2 } } });

/** Gemini answers a bad key with a 400, so that has to be recognised before the status is read. */
function normalise(err: unknown): AiProviderError {
  if (err instanceof ApiError && err.status === 400 && /api[ _]key/i.test(err.message)) return new AiProviderError("auth", err.message, err.status);
  return toProviderError(err, err instanceof ApiError ? err.status : undefined);
}

const REFUSED = new Set(["SAFETY", "RECITATION", "BLOCKLIST", "PROHIBITED_CONTENT", "SPII", "IMAGE_SAFETY", "IMAGE_PROHIBITED_CONTENT", "IMAGE_RECITATION"]);
const OTHER_KINDS = /(tts|image|audio|embedding|live|native-audio|robotics|computer-use)/;

/** Gemini 3 and later take a level, 2.5 takes a budget, anything older takes neither. */
function thinkingFor(model: string): GenerateContentConfig["thinkingConfig"] {
  const version = Number(/gemini-(\d+(?:\.\d+)?)/.exec(model)?.[1] ?? 0);
  if (version >= 3) return { thinkingLevel: ThinkingLevel.LOW };
  return version >= 2.5 ? { thinkingBudget: 1024 } : undefined;
}

export const geminiProvider: AiProvider = {
  id: "gemini",
  async generate(apiKey: string, r: AiGenerateRequest): Promise<AiGenerateResult> {
    const ask = (thinkingConfig: GenerateContentConfig["thinkingConfig"]) =>
      clientFor(apiKey, r.timeoutMs).models.generateContent({
        model: r.model,
        contents: [{ role: "user", parts: [...r.images.map(({ mimeType, data }) => ({ inlineData: { mimeType, data } })), { text: r.prompt }] }],
        config: { systemInstruction: r.system, responseMimeType: "application/json", responseJsonSchema: r.jsonSchema, maxOutputTokens: r.maxOutputTokens, ...(thinkingConfig && { thinkingConfig }) },
      });
    try {
      const thinking = r.reasoning === "low" ? thinkingFor(r.model) : undefined;
      const reply = await ask(thinking).catch((err: unknown) => {
        if (thinking && err instanceof ApiError && err.status === 400 && /thinking/i.test(err.message)) return ask(undefined);
        throw err;
      });
      const reason = reply.candidates?.[0]?.finishReason;
      if (reply.promptFeedback?.blockReason) throw new AiProviderError("refused", reply.promptFeedback.blockReason);
      if (reason && REFUSED.has(reason)) throw new AiProviderError("refused", reason);
      if (reason === "MAX_TOKENS") throw new AiProviderError("truncated", reason);
      const usage = reply.usageMetadata;
      // Thinking is billed as output.
      return { text: reply.text ?? "", inputTokens: usage?.promptTokenCount ?? 0, outputTokens: (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0) };
    } catch (err) {
      throw normalise(err);
    }
  },
  async listModels(apiKey: string): Promise<AiModelInfo[]> {
    try {
      const models: AiModelInfo[] = [];
      for await (const m of await clientFor(apiKey, LIST_TIMEOUT_MS).models.list({ config: { pageSize: 100 } })) {
        const id = (m.name ?? "").replace(/^models\//, "");
        if (id.startsWith("gemini") && m.supportedActions?.includes("generateContent") && !OTHER_KINDS.test(id)) models.push({ id, label: m.displayName ?? id, tier: modelTier("gemini", id) });
      }
      return models;
    } catch (err) {
      throw normalise(err);
    }
  },
};
