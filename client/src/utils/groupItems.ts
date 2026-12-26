import type { Priority, ShoppingListItem } from "../types/list.types"

const RANK: Record<Priority, number> = { high: 0, normal: 1, low: 2 }
/** Groups by category, so everything from one part of the market sits together, with must-buys first. */
export function groupByCategory(items: ShoppingListItem[]): { name: string; items: ShoppingListItem[] }[] {
  const groups = new Map<string, ShoppingListItem[]>()
  for (const item of items) {
    const name = item.categoryName ?? "Other"
    groups.set(name, [...(groups.get(name) ?? []), item])
  }
  return [...groups].sort(([a], [b]) => Number(a === "Other") - Number(b === "Other") || a.localeCompare(b)).map(([name, list]) => ({ name, items: list.sort((a, b) => RANK[a.priority] - RANK[b.priority] || a.name.localeCompare(b.name)) }))
}
