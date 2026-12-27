import { idempotent, wrapCall } from "../transport/http"
import type { ListParams } from "../types/api.types"
import type { CookedFood, CookInput, CorrectFoodInput, FoodView, IngredientUse } from "../types/food.types"

export const FoodEndpoints = {
  fetchAll: (params: ListParams & { view: FoodView }) => wrapCall<CookedFood[]>("GET", "/cooked-food", params),
  /** What cooking a meal would use, against what is at home. Changes nothing. */
  uses: (mealId: string, portions?: number) => wrapCall<IngredientUse[]>("GET", `/meals/${mealId}/uses`, { portions }),
  cook: (payload: CookInput) => wrapCall<{ id: string }>("POST", "/cooked-food", payload, idempotent()),
  eat: (id: string, portions: number) => wrapCall<{ portionsLeft: number }>("POST", `/cooked-food/${id}/eat`, { portions }, idempotent()),
  flag: (id: string, status: "running_low" | "finished") => wrapCall("POST", `/cooked-food/${id}/flag`, { status }),
  correct: (id: string, payload: CorrectFoodInput) => wrapCall("PUT", `/cooked-food/${id}`, payload),
  remove: (id: string) => wrapCall("DELETE", `/cooked-food/${id}`),
}
