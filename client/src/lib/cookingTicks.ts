const PREFIX = "hs-cooking:"

/** The steps done so far. Kept until the tab closes, since phones reload a page that was left for a while. */
export const cookingTicks = {
  read(mealId: string): string[] {
    try {
      return JSON.parse(sessionStorage.getItem(PREFIX + mealId) ?? "[]") as string[]
    } catch {
      return []
    }
  },
  write(mealId: string, stepIds: string[]) {
    try {
      if (stepIds.length) sessionStorage.setItem(PREFIX + mealId, JSON.stringify(stepIds))
      else sessionStorage.removeItem(PREFIX + mealId)
    } catch {
      // Storage is blocked; the ticks still live in memory while the page is open.
    }
  },
}
