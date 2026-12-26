import type { PurchaseInput } from "../types/list.types"

/**
 * Items ticked off in the market that the API hasn't confirmed yet. Markets often have poor signal and phones close
 * background tabs, so these survive a reload. Each entry is the full purchase state, which makes sending it twice harmless.
 */
export type Ticks = Record<string, PurchaseInput>
const PREFIX = "hs-ticks:"

export const pendingTicks = {
  read(listId: string): Ticks {
    try {
      return JSON.parse(localStorage.getItem(PREFIX + listId) ?? "{}") as Ticks
    } catch {
      return {}
    }
  },
  write(listId: string, ticks: Ticks) {
    try {
      if (Object.keys(ticks).length) localStorage.setItem(PREFIX + listId, JSON.stringify(ticks))
      else localStorage.removeItem(PREFIX + listId)
    } catch {
      // Storage is blocked; the ticks still live in memory while the page is open.
    }
  },
  clearAll() {
    try {
      for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key)
    } catch {
      // Nothing stored.
    }
  },
}
