import { Trash2 } from "lucide-react"
import { useState } from "react"
import { useListDraft } from "../../hooks/useAi"
import { useAddToList } from "../../hooks/useLists"
import type { ListDraft } from "../../types/ai.types"
import { rowKey, rowValue } from "../../utils/aiDraft"
import { amountField, asText } from "../../utils/formSchemas"
import { plural } from "../../utils/labels"
import type { Unit } from "../../utils/units"
import { Button, IconButton } from "../shared/Button"
import { Input, Textarea } from "../shared/Field"
import { UnitSelect } from "../shared/Pickers"
import { AiDraftButton, AiError, MadeWith } from "./AiDraftButton"
import { AiFieldMark } from "./AiFieldMark"
import { AiPanel } from "./AiPanel"
import { Unclear } from "./Unclear"

interface Row {
  key: number
  item: { itemId?: string; name: string }
  quantity: string
  unit: Unit
}
const toRows = (d: ListDraft): Row[] => d.items.map((i, key) => ({ key, item: { itemId: i.itemId ?? undefined, name: i.name }, quantity: asText(i.quantity), unit: i.unit }))
const problem = (quantity: string) => {
  const r = amountField.safeParse(quantity)
  return r.success ? undefined : r.error.issues[0].message
}

/** A whole list typed, pasted or dictated at once, split into items to check before they are added. */
export function QuickList({ listId }: { listId: string }) {
  const draft = useListDraft()
  const add = useAddToList(listId)
  const [words, setWords] = useState("")
  const [result, setResult] = useState<ListDraft | null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const change = (key: number, patch: Partial<Row>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const clear = () => {
    setResult(null)
    setRows([])
  }
  const read = () =>
    draft.run(words.trim(), {
      onSuccess: (d) => {
        setResult(d)
        setRows(toRows(d))
      },
    })
  const save = () =>
    add.run(
      rows.map(({ item, quantity, unit }) => ({ ...(item.itemId ? { itemId: item.itemId } : { name: item.name }), quantity: amountField.parse(quantity), unit })),
      {
        onSuccess: () => {
          clear()
          setWords("")
        },
      },
    )
  return (
    <AiPanel title="Add a whole list at once" hint="Type or paste it any way you like, then check the items." data-cy="quick-list">
      <Textarea label="Your list" rows={4} maxLength={4000} placeholder="e.g. 2 derica rice, half kg crayfish, onions, 3 tins of tomato" value={words} onChange={(e) => setWords(e.target.value)} data-cy="quick-list-words" />
      <AiDraftButton
        feature="list_draft"
        loading={draft.loading}
        disabled={words.trim().length < 2 || add.loading}
        onClick={read}
        invitation="AI can turn a pasted list into items, but it isn't set up yet. You can still add items one by one above."
        disclosure={(p) => `Sends this text and the names of your items to ${p}. Nothing is added until you say so.`}
        data-cy="quick-list-draft"
      >
        {result ? "Read it again" : "Find the items"}
      </AiDraftButton>
      <AiError message={draft.error} error={draft.rawError} />
      {result && (
        <div className="space-y-3">
          <Unclear lines={result.unclear} />
          {rows.length > 0 ? (
            <ul className="divide-y divide-line border-y border-line" aria-label="Items found">
              {rows.map((r, i) => (
                <li key={r.key} className="py-3" data-cy="quick-list-row">
                  <div className="grid grid-cols-[5rem_minmax(0,1fr)_auto] items-start gap-2 sm:grid-cols-[minmax(0,1fr)_5rem_8rem_auto] sm:items-center">
                    <p className="col-span-3 text-sm font-semibold break-words sm:col-span-1">{r.item.name}</p>
                    <Input
                      label={`Amount of ${r.item.name}`}
                      hideLabel
                      inputMode="decimal"
                      autoComplete="off"
                      value={r.quantity}
                      error={problem(r.quantity)}
                      onChange={(e) => change(r.key, { quantity: e.target.value })}
                      data-cy="quick-list-quantity"
                    />
                    <UnitSelect label={`Unit for ${r.item.name}`} hideLabel value={r.unit} onChange={(e) => change(r.key, { unit: e.target.value as Unit })} data-cy="quick-list-unit" />
                    <IconButton label={`Leave out ${r.item.name}`} onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))} data-cy="quick-list-remove">
                      <Trash2 className="size-5" aria-hidden />
                    </IconButton>
                  </div>
                  <AiFieldMark mark={result.items[r.key]?.suggested ? { value: rowValue(toRows(result)[r.key]), suggested: true } : undefined} value={rowValue(r)} key={`${rowKey(r)}${i}`} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-fg-muted">{result.items.length ? "You've left out every item." : "No items were found in that. Try naming what you want to buy."}</p>
          )}
          <div className="flex flex-wrap gap-2.5">
            <Button loading={add.loading} disabled={!rows.length || rows.some((r) => problem(r.quantity))} onClick={save} data-cy="quick-list-save">
              Add {plural(rows.length, "item")}
            </Button>
            <Button variant="secondary" disabled={add.loading} onClick={clear} data-cy="quick-list-discard">
              Discard
            </Button>
          </div>
          <MadeWith model={result.model} tokens={result.creditsCharged} />
        </div>
      )}
    </AiPanel>
  )
}
