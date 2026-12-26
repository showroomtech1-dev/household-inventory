import { MealEndpoints } from "../endpoints/meal.endpoints"
import type { GenerateListInput, MealInput, MealPick } from "../types/meal.types"
import { plural } from "../utils/labels"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery, usePaginatedQuery } from "./useApi"

export function useMeals(filters: { search?: string; favourites?: boolean }, limit = 24) {
  return usePaginatedQuery(["meals", filters, limit], (page) => MealEndpoints.fetchAll({ ...filters, page, limit }))
}
export const useMealTemplates = (enabled = true) => useApiQuery(["meal-templates"], MealEndpoints.templates, { enabled })

export function useMealActions() {
  const invalidate = AFFECTS.meal
  return {
    save: useApiMutation((v: { id?: string; input: MealInput }) => (v.id ? MealEndpoints.update(v.id, v.input) : MealEndpoints.create(v.input)), { success: "Meal saved", invalidate }),
    favourite: useApiMutation((v: { id: string; isFavourite: boolean }) => MealEndpoints.setFavourite(v.id, v.isFavourite), {
      success: (_, v) => (v.isFavourite ? "Added to favourites" : "Removed from favourites"),
      invalidate: [["meals"], ["meal"]],
    }),
    remove: useApiMutation(MealEndpoints.remove, { success: "Meal deleted", invalidate }),
    addTemplates: useApiMutation(MealEndpoints.addTemplates, { success: (_, keys) => `${plural(keys.length, "meal")} added`, invalidate }),
  }
}
export const useMeal = (id: string) => useApiQuery(["meal", id], () => MealEndpoints.fetchById(id), { enabled: Boolean(id) })

/** What the chosen meals need, set against what is at home. */
export const useMealPlan = (meals: MealPick[]) => useApiQuery(["meal-plan", meals], () => MealEndpoints.plan(meals), { enabled: meals.length > 0, staleTime: 0, keepPrevious: true })

export function useGenerateList() {
  return useApiMutation((v: GenerateListInput) => MealEndpoints.generate(v), { invalidate: [...AFFECTS.list, ["meals"], ["meal"]] })
}
