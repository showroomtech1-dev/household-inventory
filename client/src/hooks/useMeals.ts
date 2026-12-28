import { MealEndpoints } from "../endpoints/meal.endpoints"
import { unwrap } from "../transport/http"
import type { GenerateListInput, Meal, MealInput, MealPick, MealStep } from "../types/meal.types"
import type { Picture } from "../utils/photo"
import { plural } from "../utils/labels"
import { AFFECTS } from "./queryKeys"
import { useApiMutation, useApiQuery, usePaginatedQuery } from "./useApi"

export function useMeals(filters: { search?: string; favourites?: boolean }, limit = 24) {
  return usePaginatedQuery(["meals", filters, limit], (page) => MealEndpoints.fetchAll({ ...filters, page, limit }))
}
export const useMealTemplates = (enabled = true) => useApiQuery(["meal-templates"], MealEndpoints.templates, { enabled })

/** One at a time, once the meal is saved, so a weak signal can lose a photo but never the words. Returns how many were lost. */
async function sendPhotos(meal: Meal, photos: (Picture | null | undefined)[]): Promise<number> {
  let lost = 0
  for (const [i, step] of meal.steps.entries()) {
    const photo = photos[i]
    if (photo || (photo === null && step.photo)) await MealEndpoints.setStepPhoto(meal.id, step.id, photo).catch(() => lost++)
  }
  return lost
}

export function useMealActions() {
  const invalidate = AFFECTS.meal
  return {
    /** `photos` lines up with the steps: null takes one off, undefined leaves it alone. */
    save: useApiMutation(
      async ({ id, input, photos }: { id?: string; input: MealInput; photos: (Picture | null | undefined)[] }) => {
        const res = await (id ? MealEndpoints.update(id, input) : MealEndpoints.create(input))
        return { ...res, data: { photosLost: await sendPhotos(unwrap(res), photos) } }
      },
      { success: (r) => (r.photosLost ? `Meal saved, but ${plural(r.photosLost, "photo")} didn't send. Open the meal to try again.` : "Meal saved"), invalidate },
    ),
    favourite: useApiMutation((v: { id: string; isFavourite: boolean }) => MealEndpoints.setFavourite(v.id, v.isFavourite), {
      success: (_, v) => (v.isFavourite ? "Added to favourites" : "Removed from favourites"),
      invalidate: [["meals"], ["meal"]],
    }),
    remove: useApiMutation(MealEndpoints.remove, { success: "Meal deleted", invalidate }),
    addTemplates: useApiMutation(MealEndpoints.addTemplates, { success: (_, keys) => `${plural(keys.length, "meal")} added`, invalidate }),
  }
}
export const useMeal = (id: string) => useApiQuery(["meal", id], () => MealEndpoints.fetchById(id), { enabled: Boolean(id) })

/** Keyed by the photo, which gets a new id whenever it is replaced. */
export const useStepPhoto = (mealId: string, step: MealStep, open: boolean) => useApiQuery(["step-photo", step.photo?.id], () => MealEndpoints.fetchStepPhoto(mealId, step.id), { enabled: open && step.photo !== null, staleTime: Infinity })

/** What the chosen meals need, set against what is at home. */
export const useMealPlan = (meals: MealPick[]) => useApiQuery(["meal-plan", meals], () => MealEndpoints.plan(meals), { enabled: meals.length > 0, staleTime: 0, keepPrevious: true })

export function useGenerateList() {
  return useApiMutation((v: GenerateListInput) => MealEndpoints.generate(v), { invalidate: [...AFFECTS.list, ["meals"], ["meal"]] })
}
