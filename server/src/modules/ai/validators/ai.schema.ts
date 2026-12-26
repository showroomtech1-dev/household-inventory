import { z } from "zod";
import { AI_IMAGE_TYPES, AI_PROVIDERS } from "../../../infrastructure/ai/aiProvider";
import { paginationQuery } from "../../../shared/pagination/paginate";
import { idParams, isoDateTime, note, queryBool, trimmed, unit, uuid } from "../../../shared/utils/zod";
import { AI_FEATURES, MAX_FAVORITE_MODELS, MAX_GRANT } from "../domain/features";

const feature = z.enum(AI_FEATURES);
const model = trimmed(1, 200);
const apiKey = z.string().trim().max(500, "That key is too long");
const baseUrl = z.string().trim().max(500).nullish();
const keyCheck = z.object({ provider: z.enum(AI_PROVIDERS), apiKey, baseUrl });
/** A hosted provider's key is always longer than this; a self-hosted Ollama may have none. */
const TOO_SHORT = { message: "That key looks too short. Copy the whole key.", path: ["apiKey"] };
const longEnough = (v: { provider: string; apiKey: string }) => v.provider === "ollama" || v.apiKey.length >= 10;

export const statusSchema = z.object({ query: z.object({ feature: feature.optional() }) });
export const keyModelsSchema = z.object({ body: keyCheck.refine(longEnough, TOO_SHORT) });
export const addKeySchema = z.object({ body: keyCheck.extend({ name: note(60), model }).refine(longEnough, TOO_SHORT) });
export const updateKeySchema = z.object({ params: idParams("id"), body: z.object({ name: note(60), model, baseUrl, apiKey }).partial() });
export const keyIdSchema = z.object({ params: idParams("id") });
export const keyModelSchema = z.object({ params: idParams("id"), body: z.object({ model }) });
export const favoriteModelsSchema = z.object({ params: idParams("id"), body: z.object({ models: z.array(model).max(MAX_FAVORITE_MODELS, `Star up to ${MAX_FAVORITE_MODELS} models`) }) });
export const pinFeatureSchema = z.object({ params: z.object({ feature }), body: z.object({ keyId: uuid, model }) });
export const unpinFeatureSchema = z.object({ params: z.object({ feature }) });
export const keyUsageSchema = z.object({ query: z.object({ since: isoDateTime }) });
export const usageReportSchema = z.object({ query: z.object({ days: z.coerce.number().int().min(1).max(90).default(30) }) });

export const historySchema = z.object({ query: z.object(paginationQuery) });
export const clearHistorySchema = z.object({ query: z.object({ dryRun: queryBool.default("false") }) });
export const listAccountsSchema = z.object({ query: z.object({ ...paginationQuery, search: z.string().trim().max(100).optional() }) });
export const meteringSchema = z.object({ body: z.object({ metered: z.boolean() }) });
export const grantSchema = z.object({
  body: z.object({
    userId: uuid,
    tokens: z
      .number({ message: "Enter a number" })
      .int("Use a whole number")
      .min(-MAX_GRANT, "That's too many at once")
      .max(MAX_GRANT, "That's too many at once")
      .refine((n) => n !== 0, "Enter a number"),
    note: note(200),
  }),
});

const answers = z.array(z.object({ question: trimmed(1, 300), answer: trimmed(1, 500) })).max(10);
export const mealDraftSchema = z.object({
  body: z.object({
    description: trimmed(2, 2000),
    answers: answers.default([]),
    /** What is in the form now, saved or not. */
    current: z
      .object({
        name: z.string().trim().max(120),
        description: z.string().trim().max(1000),
        servings: z.string().trim().max(10),
        ingredients: z.array(z.object({ name: z.string().trim().max(120), quantity: z.string().trim().max(20), unit })).max(60),
      })
      .partial()
      .optional(),
  }),
});
export const listDraftSchema = z.object({ body: z.object({ text: trimmed(2, 4000) }) });
export const unitHintSchema = z.object({ body: z.object({ name: trimmed(2, 120) }) });
export const receiptDraftSchema = z.object({
  body: z.object({
    images: z
      .array(
        z.object({
          mimeType: z.enum(AI_IMAGE_TYPES, { message: "Use a photo or a PDF" }),
          data: z
            .string()
            .min(100, "That file is empty")
            .max(6_000_000, "That file is too large")
            .regex(/^[A-Za-z0-9+/]+={0,2}$/, "That file couldn't be read"),
        }),
      )
      .min(1, "Add a photo")
      .max(3, "Add up to 3 photos"),
  }),
});

export type AddKeyInput = z.infer<typeof addKeySchema>["body"];
export type KeyCheckInput = z.infer<typeof keyModelsSchema>["body"];
export type UpdateKeyInput = z.infer<typeof updateKeySchema>["body"];
export type GrantInput = z.infer<typeof grantSchema>["body"];
export type ListAccountsQuery = z.infer<typeof listAccountsSchema>["query"];
export type MealDraftInput = z.infer<typeof mealDraftSchema>["body"];
export type ListDraftInput = z.infer<typeof listDraftSchema>["body"];
export type UnitHintInput = z.infer<typeof unitHintSchema>["body"];
export type ReceiptDraftInput = z.infer<typeof receiptDraftSchema>["body"];
