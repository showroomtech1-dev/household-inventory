import { CalendarClock, Plus, Users } from "lucide-react"
import { useAddToList } from "../../hooks/useLists"
import type { Suggestion } from "../../types/insight.types"
import type { AddListItem } from "../../types/list.types"
import { formatQuantity } from "../../utils/units"
import { Button } from "../shared/Button"
import { Jar } from "../shared/Jar"
import { RowList } from "../shared/Layout"

const toLine = (s: Suggestion): AddListItem => ({ itemId: s.itemId, quantity: s.quantity, unit: s.unit, source: s.kind === "finished" || s.kind === "running_low" ? "inventory" : "suggestion" })

function KindIcon({ kind }: { kind: Suggestion["kind"] }) {
  if (kind === "finished" || kind === "running_low") return <Jar status={kind} className="size-6" />
  const Icon = kind === "due" ? CalendarClock : Users
  return <Icon className="size-5.5 text-info" aria-hidden />
}

/** Each suggestion says why it is here. Nothing goes on a list until it is added. */
export function SuggestionList({ items, listId, limit = 6 }: { items: Suggestion[]; listId?: string; limit?: number }) {
  const add = useAddToList(listId)
  const shown = items.slice(0, limit)
  const busy = (s: Suggestion) => add.variables?.length === 1 && add.variables[0].itemId === s.itemId
  return (
    <>
      <RowList aria-label="Suggestions">
        {shown.map((s) => (
          <li key={s.itemId} className="flex items-center gap-3 py-3 pr-3 pl-4" data-cy="suggestion">
            <KindIcon kind={s.kind} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-fg">
                {s.name} <span className="font-normal text-fg-muted">{formatQuantity(s.quantity, s.unit)}</span>
              </p>
              <p className="text-xs text-fg-muted">{s.reason}</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              loading={busy(s)}
              disabled={add.loading}
              onClick={() => add.run([toLine(s)])}
              icon={<Plus className="size-4" aria-hidden />}
              aria-label={`Add ${s.name} to the list`}
              data-cy="suggestion-add"
            >
              Add
            </Button>
          </li>
        ))}
      </RowList>
      {shown.length > 1 && (
        <Button variant="secondary" className="mt-3 w-full sm:w-auto" disabled={add.loading} loading={(add.variables?.length ?? 0) > 1} onClick={() => add.run(shown.map(toLine))} data-cy="suggestion-add-all">
          Add all {shown.length} to the list
        </Button>
      )}
    </>
  )
}
