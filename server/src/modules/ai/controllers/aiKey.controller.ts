import type { Request, RequestHandler } from "express";
import type { ZodTypeAny, z } from "zod";
import type { Actor } from "../../../shared/http/actor";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import type { AiKeyScope } from "../domain/features";
import { AiCredentialService } from "../services/aiCredential.service";
import { AiUsageService } from "../services/aiUsage.service";
import * as s from "../validators/ai.schema";

const keys = AiCredentialService.Instance;
const usage = AiUsageService.Instance;

/** The same handlers for a person's own keys and the shared ones; only the scope differs. */
export function aiKeyController(scope: AiKeyScope) {
  const handle =
    <S extends ZodTypeAny>(schema: S, message: string, work: (actor: Actor, v: z.infer<S>) => Promise<unknown>, status = 200): RequestHandler =>
    async (req: Request, res) => {
      const data = (await work(authUser(req), input(req, schema))) ?? null;
      res.status(status).json(status === 201 ? ApiResponse.created(message, data) : ApiResponse.ok(message, data));
    };
  const list: RequestHandler = async (req, res) => {
    res.json(ApiResponse.ok("AI keys fetched", { keys: await keys.list(authUser(req), scope), storageReady: keys.storageReady }));
  };
  return {
    list,
    usage: handle(s.keyUsageSchema, "Today's use fetched", (a, v) => usage.today(a, scope, new Date(v.query.since))),
    modelsForNew: handle(s.keyModelsSchema, "Key accepted", (a, v) => keys.modelsForNewKey(a, scope, v.body)),
    modelsForSaved: handle(s.keyIdSchema, "Models fetched", (a, v) => keys.modelsForSavedKey(a, scope, v.params.id)),
    add: handle(s.addKeySchema, "Key saved", (a, v) => keys.add(a, scope, v.body), 201),
    change: handle(s.updateKeySchema, "Key updated", (a, v) => keys.change(a, scope, v.params.id, v.body)),
    activate: handle(s.keyIdSchema, "Key in use", (a, v) => keys.activate(a, scope, v.params.id)),
    setModel: handle(s.keyModelSchema, "Model changed", (a, v) => keys.setModel(a, scope, v.params.id, v.body.model)),
    setFavorites: handle(s.favoriteModelsSchema, "Starred models saved", (a, v) => keys.setFavoriteModels(a, scope, v.params.id, v.body.models)),
    remove: handle(s.keyIdSchema, "Key removed", (a, v) => keys.remove(a, scope, v.params.id)),
    pin: handle(s.pinFeatureSchema, "Model chosen", (a, v) => keys.setFeatureModel(a, scope, v.params.feature, v.body)),
    unpin: handle(s.unpinFeatureSchema, "Back to the key in use", (a, v) => keys.setFeatureModel(a, scope, v.params.feature, null)),
  };
}
