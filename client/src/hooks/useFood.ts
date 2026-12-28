import { FoodEndpoints } from "../endpoints/food.endpoints"
import type { CookedFood, CookInput, EditFoodInput, FoodView } from "../types/food.types"
import { plural } from "../utils/labels"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery, usePaginatedQuery } from "./useApi"

export const useCookedFood = (view: FoodView) => usePaginatedQuery(["food", "list", view], (page) => FoodEndpoints.fetchAll({ view, page, limit: 20 }))
export const useFood = (id: string) => useApiQuery(["food", "item", id], () => FoodEndpoints.fetchById(id), { enabled: Boolean(id), staleTime: 0, refetchOnFocus: false })
export const useRecipe = (mealId: string, portions: number | undefined, enabled = true) =>
  useApiQuery(["food", "recipe", mealId, portions], () => FoodEndpoints.recipe(mealId, portions), { enabled: enabled && Boolean(mealId), staleTime: 0, refetchOnFocus: false })
export const useCook = () =>
  useApiMutation((v: CookInput) => FoodEndpoints.cook(v), {
    success: (_, v) => (v.mealId ? { message: "Saved", action: { label: "How it's made", to: `/meals/${v.mealId}/steps` } } : "Saved"),
    invalidate: [...AFFECTS.food, ...AFFECTS.stock],
  })
export const useEditFood = () => useApiMutation((v: { id: string; input: EditFoodInput }) => FoodEndpoints.update(v.id, v.input), { success: "Saved", invalidate: [...AFFECTS.food, ...AFFECTS.stock] })

export function useFoodActions() {
  const invalidate = AFFECTS.food
  return {
    eat: useApiMutation((v: { food: CookedFood; portions: number }) => FoodEndpoints.eat(v.food.id, v.portions), {
      success: (r, v) => (r.portionsLeft ? `${plural(r.portionsLeft, "portion")} of ${v.food.name} left` : `${v.food.name} has finished`),
      invalidate,
    }),
    flag: useApiMutation((v: { food: CookedFood; status: "running_low" | "finished" }) => FoodEndpoints.flag(v.food.id, v.status), {
      success: (_, v) => `${v.food.name} marked as ${v.status === "finished" ? "finished" : "almost finished"}`,
      invalidate,
    }),
    remove: useApiMutation(FoodEndpoints.remove, { success: "Removed", invalidate }),
  }
}
