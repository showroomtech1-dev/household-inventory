import express, { Router } from "express";
import type { Permission } from "../../../config/permissions";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { aiRateLimiter } from "../../../shared/middleware/rateLimiter.middleware";
import { validate } from "../../../shared/middleware/validate.middleware";
import { AiController as C } from "../controllers/ai.controller";
import { aiKeyController } from "../controllers/aiKey.controller";
import type { AiKeyScope } from "../domain/features";
import * as s from "../validators/ai.schema";

/** Photos are far larger than anything else the API takes, so only this path reads a big body, and only once someone is signed in. */
export const PHOTO_PATH = "/ai/receipt-draft";
const photoBody = express.json({ limit: "20mb" });

/** Only routes that call a provider count against the AI limit; changing a setting doesn't. */
function keyRoutes(base: string, permission: Permission, scope: AiKeyScope): Router {
  const K = aiKeyController(scope);
  const allowed = authorise(permission);
  return Router()
    .get(`${base}/credentials`, allowed, K.list)
    .get(`${base}/key-usage`, allowed, validate(s.keyUsageSchema), K.usage)
    .post(`${base}/credentials`, allowed, aiRateLimiter, validate(s.addKeySchema), K.add)
    .post(`${base}/credentials/models`, allowed, aiRateLimiter, validate(s.keyModelsSchema), K.modelsForNew)
    .put(`${base}/credentials/:id`, allowed, aiRateLimiter, validate(s.updateKeySchema), K.change)
    .post(`${base}/credentials/:id/models`, allowed, aiRateLimiter, validate(s.keyIdSchema), K.modelsForSaved)
    .post(`${base}/credentials/:id/activate`, allowed, validate(s.keyIdSchema), K.activate)
    .put(`${base}/credentials/:id/model`, allowed, validate(s.keyModelSchema), K.setModel)
    .put(`${base}/credentials/:id/favorite-models`, allowed, validate(s.favoriteModelsSchema), K.setFavorites)
    .delete(`${base}/credentials/:id`, allowed, validate(s.keyIdSchema), K.remove)
    .put(`${base}/feature-models/:feature`, allowed, validate(s.pinFeatureSchema), K.pin)
    .delete(`${base}/feature-models/:feature`, allowed, validate(s.unpinFeatureSchema), K.unpin);
}

export const aiRoutes = Router()
  .get("/ai/status", authorise("ai.use"), validate(s.statusSchema), C.status)
  .post("/ai/meal-draft", authorise("ai.use"), aiRateLimiter, validate(s.mealDraftSchema), C.mealDraft)
  .post("/ai/list-draft", authorise("ai.use"), aiRateLimiter, validate(s.listDraftSchema), C.listDraft)
  .post("/ai/unit-hint", authorise("ai.use"), aiRateLimiter, validate(s.unitHintSchema), C.unitHint)
  .post(PHOTO_PATH, authorise("ai.use"), aiRateLimiter, photoBody, validate(s.receiptDraftSchema), C.receiptDraft)
  .get("/ai/me/credits", authorise("ai.use"), validate(s.historySchema), C.creditHistory)
  .post("/ai/me/credits/clear-history", authorise("ai.use"), validate(s.clearHistorySchema), C.clearCreditHistory)
  .get("/ai/platform/credits/summary", authorise("ai.managecredits"), C.creditSummary)
  .get("/ai/platform/credits/accounts", authorise("ai.managecredits"), validate(s.listAccountsSchema), C.creditAccounts)
  .post("/ai/platform/credits/grants", authorise("ai.managecredits"), validate(s.grantSchema), C.grant)
  .put("/ai/platform/credits/metering", authorise("ai.managecredits"), validate(s.meteringSchema), C.setMetering)
  .get("/ai/platform/usage", authorise("ai.managekeys"), validate(s.usageReportSchema), C.usageReport)
  .use(keyRoutes("/ai/me", "ai.ownkey", "own"))
  .use(keyRoutes("/ai/platform", "ai.managekeys", "platform"));
