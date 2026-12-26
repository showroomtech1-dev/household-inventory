import { useQueryClient } from "@tanstack/react-query"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useToast } from "../contexts/ToastContext"
import { ListEndpoints } from "../endpoints/list.endpoints"
import { pendingTicks, type Ticks } from "../lib/pendingTicks"
import { unwrap } from "../transport/http"
import type { PurchaseInput, ShoppingList, ShoppingListItem } from "../types/list.types"
import { errorMessage, isTemporary } from "../utils/errors"
import { AFFECTS } from "./queryKeys"

const RETRY_MS = 15_000

function applyTick(item: ShoppingListItem, tick: PurchaseInput | undefined): ShoppingListItem {
  if (!tick) return item
  if (!tick.purchased) return { ...item, purchasedAt: null, purchasedQuantity: null, purchasedUnit: null, totalPrice: null }
  return {
    ...item,
    purchasedAt: item.purchasedAt ?? new Date().toISOString(),
    purchasedQuantity: tick.quantity ?? item.purchasedQuantity ?? item.quantity,
    purchasedUnit: tick.unit ?? item.purchasedUnit ?? item.unit,
    totalPrice: tick.totalPrice === undefined ? item.totalPrice : tick.totalPrice,
  }
}

/**
 * Ticking items off, made for bad signal: the tick shows at once, is kept on the phone, and is sent as soon as the API answers.
 * `list` is the server's list with unsent ticks laid over it.
 */
export function usePurchases(listId: string, serverList: ShoppingList | null) {
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const [ticks, setTicks] = useState<Ticks>(() => pendingTicks.read(listId))
  const [stuck, setStuck] = useState(false)
  const current = useRef(ticks)
  const sending = useRef(false)

  const store = useCallback(
    (next: Ticks) => {
      current.current = next
      pendingTicks.write(listId, next)
      setTicks(next)
    },
    [listId],
  )

  const flush = useCallback(async () => {
    if (sending.current) return
    sending.current = true
    try {
      while (Object.keys(current.current).length) {
        const batch = current.current
        for (const [id, tick] of Object.entries(batch)) {
          try {
            unwrap(await ListEndpoints.purchase(listId, id, tick))
          } catch (err) {
            // No signal: everything stays put, and sending it again later does no harm.
            if (isTemporary(err)) return setStuck(true)
            notify(errorMessage(err), "error")
          }
        }
        setStuck(false)
        // Refresh first, then drop the overlay, so a tick never flickers off and on.
        await Promise.all(AFFECTS.list.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
        store(Object.fromEntries(Object.entries(current.current).filter(([id, tick]) => batch[id] !== tick)))
      }
    } finally {
      sending.current = false
    }
  }, [listId, notify, queryClient, store])

  const count = Object.keys(ticks).length
  useEffect(() => {
    void flush()
    const again = () => void flush()
    window.addEventListener("online", again)
    return () => window.removeEventListener("online", again)
  }, [flush])
  useEffect(() => {
    if (!stuck) return
    const timer = setInterval(() => void flush(), RETRY_MS)
    return () => clearInterval(timer)
  }, [stuck, flush])

  const setPurchase = useCallback(
    (lineId: string, input: PurchaseInput) => {
      store({ ...current.current, [lineId]: input })
      void flush()
    },
    [store, flush],
  )

  const list = useMemo(() => {
    if (!serverList) return null
    const items = serverList.items.map((i) => applyTick(i, ticks[i.id]))
    const bought = items.filter((i) => i.purchasedAt)
    return { ...serverList, items, purchasedCount: bought.length, spent: bought.reduce((sum, i) => sum + (i.totalPrice ?? 0), 0) }
  }, [serverList, ticks])

  return { list, setPurchase, unsaved: stuck ? count : 0, pending: count }
}
