import { idempotent, PHOTO_WAIT, wrapCall } from "../transport/http"
import type { ListParams } from "../types/api.types"
import type { Picture } from "../utils/photo"
import type { GenerateListInput, GenerateListResult, Meal, MealInput, MealListItem, MealPick, MealTemplate, PlannedIngredient } from "../types/meal.types"

export const MealEndpoints = {
  fetchAll: (params: ListParams & { favourites?: boolean }) => wrapCall<MealListItem[]>("GET", "/meals", params),
  fetchById: (id: string) => wrapCall<Meal>("GET", `/meals/${id}`),
  create: (payload: MealInput) => wrapCall<Meal>("POST", "/meals", payload),
  update: (id: string, payload: MealInput) => wrapCall<Meal>("PUT", `/meals/${id}`, payload),
  setFavourite: (id: string, isFavourite: boolean) => wrapCall("PATCH", `/meals/${id}/favourite`, { isFavourite }),
  remove: (id: string) => wrapCall("DELETE", `/meals/${id}`),
  fetchStepPhoto: (id: string, stepId: string) => wrapCall<{ data: string }>("GET", `/meals/${id}/steps/${stepId}/photo`, undefined, PHOTO_WAIT),
  /** Null takes the photo off. */
  setStepPhoto: (id: string, stepId: string, photo: Picture | null) => (photo ? wrapCall("PUT", `/meals/${id}/steps/${stepId}/photo`, photo, PHOTO_WAIT) : wrapCall("DELETE", `/meals/${id}/steps/${stepId}/photo`)),
  templates: () => wrapCall<MealTemplate[]>("GET", "/meals/templates"),
  addTemplates: (keys: string[]) => wrapCall<unknown>("POST", "/meals/templates", { keys }),
  /** Works out what is needed against what is at home. Changes nothing. */
  plan: (meals: MealPick[]) => wrapCall<PlannedIngredient[]>("POST", "/meals/plan", { meals }),
  generate: (payload: GenerateListInput) => wrapCall<GenerateListResult>("POST", "/meals/generate", payload, idempotent()),
}
