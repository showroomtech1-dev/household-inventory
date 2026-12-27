import { idempotent, wrapCall } from "../transport/http"
import type { ListParams } from "../types/api.types"
import type { CookedFood, CookInput, EditFoodInput, FoodIngredient, FoodView } from "../types/food.types"

export const FoodEndpoints = {
  fetchAll: (params: ListParams & { view: FoodView }) => wrapCall<CookedFood[]>("GET", "/cooked-food", params),
  fetchById: (id: string) => wrapCall<CookedFood>("GET", `/cooked-food/${id}`),
  /** What cooking a meal would use, beside what is at home. Changes nothing. */
  recipe: (mealId: string, portions?: number) => wrapCall<FoodIngredient[]>("GET", `/meals/${mealId}/uses`, { portions }),
  cook: (payload: CookInput) => wrapCall<{ id: string }>("POST", "/cooked-food", payload, idempotent()),
  eat: (id: string, portions: number) => wrapCall<{ portionsLeft: number }>("POST", `/cooked-food/${id}/eat`, { portions }, idempotent()),
  flag: (id: string, status: "running_low" | "finished") => wrapCall("POST", `/cooked-food/${id}/flag`, { status }),
  update: (id: string, payload: EditFoodInput) => wrapCall("PUT", `/cooked-food/${id}`, payload),
  remove: (id: string) => wrapCall("DELETE", `/cooked-food/${id}`),
}
