import type { QueryKey } from "@tanstack/react-query"

/** What each kind of change can alter on screen, so every mutation refreshes the same places. */
export const AFFECTS: Record<"list" | "stock" | "trip" | "review" | "meal" | "food" | "market" | "category" | "notification" | "reminder" | "ai" | "member", QueryKey[]> = {
  list: [["lists"], ["list"], ["dashboard"], ["suggestions"], ["inventory"], ["items"]],
  stock: [["inventory"], ["items"], ["list"], ["meal-plan"], ["dashboard"], ["suggestions"], ["notifications"]],
  trip: [["trips"], ["trip"], ["trip-day"], ["lists"], ["list"], ["inventory"], ["items"], ["prices"], ["reports"], ["markets"], ["dashboard"], ["suggestions"], ["notifications"], ["meal-plan"]],
  review: [["trip-day"], ["trip"], ["trips"], ["list"], ["dashboard"]],
  meal: [["meals"], ["meal"], ["meal-plan"], ["meal-templates"], ["items"]],
  food: [["food"], ["dashboard"], ["notifications"]],
  market: [["markets"], ["lists"], ["list"], ["trips"], ["trip"], ["prices"], ["reports"], ["dashboard"]],
  category: [["categories"], ["items"], ["inventory"], ["list"], ["meal"], ["prices"], ["reports"]],
  notification: [["notifications"]],
  reminder: [["reminders"], ["dashboard"]],
  ai: [["ai"]],
  member: [["members"], ["households"]],
}
