import { Plus } from "lucide-react"
import { useId, useState, type KeyboardEvent } from "react"
import { useItemSearch } from "../../hooks/useCatalogue"
import { useDebounce } from "../../hooks/useDebounce"
import type { CatalogueItem } from "../../types/catalogue.types"
import { cn } from "../../utils/cn"
import type { ItemValue } from "../../utils/formSchemas"
import { formatQuantity } from "../../utils/units"
import { FieldShell } from "./Field"

interface Props {
  label: string
  value: ItemValue
  /** `item` is set when a known item was picked, so its usual unit and last amount can be filled in. */
  onChange: (value: ItemValue, item?: CatalogueItem) => void
  error?: string
  hint?: string
  hideLabel?: boolean
  placeholder?: string
  className?: string
  "data-cy"?: string
}

const describe = (i: CatalogueItem) => (i.lastPurchase ? `Last bought ${formatQuantity(i.lastPurchase.quantity, i.lastPurchase.unit)}` : (i.categoryName ?? "In your items"))

/** Type to find an item the household already uses, or carry on typing to name a new one. */
export function ItemPicker({ label, value, onChange, error, hint, hideLabel, placeholder = "e.g. Rice", className, ...rest }: Props) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const typed = value.name.trim()
  const search = useDebounce(typed, 250)
  const { data } = useItemSearch(search, open)
  const items = open ? (data ?? []) : []
  const exact = items.find((i) => i.name.toLowerCase() === typed.toLowerCase())
  const showNew = open && typed.length > 0 && !exact && search === typed
  const showList = open && (items.length > 0 || showNew)

  const pick = (item: CatalogueItem) => {
    onChange({ itemId: item.id, name: item.name }, item)
    setOpen(false)
    setActive(-1)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && showList) {
      e.stopPropagation()
      setOpen(false)
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && items.length) {
      e.preventDefault()
      setOpen(true)
      setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length)
    } else if (e.key === "Enter" && showList && items[active]) {
      e.preventDefault()
      pick(items[active])
    }
  }
  const close = () => {
    setOpen(false)
    // A name typed in full is the known item, not a second one with the same name.
    if (!value.itemId && exact) onChange({ itemId: exact.id, name: exact.name }, exact)
  }

  return (
    <FieldShell {...{ label, hint, error, hideLabel, className }}>
      {(field) => (
        <div className="relative">
          <input
            {...field}
            {...rest}
            className="control h-11"
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={items[active] ? `${listId}-${active}` : undefined}
            autoComplete="off"
            autoCapitalize="sentences"
            placeholder={placeholder}
            maxLength={120}
            value={value.name}
            onChange={(e) => {
              onChange({ name: e.target.value })
              setOpen(true)
              setActive(-1)
            }}
            onFocus={() => setOpen(true)}
            onBlur={close}
            onKeyDown={onKeyDown}
          />
          {showList && (
            <div className="absolute inset-x-0 top-full z-30 mt-1.5 max-h-64 overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-pop">
              <ul id={listId} role="listbox" aria-label={`${label} matches`}>
                {items.map((item, i) => (
                  <li
                    key={item.id}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    // Before blur, so the pick isn't lost.
                    onPointerDown={(e) => {
                      e.preventDefault()
                      pick(item)
                    }}
                    className={cn("cursor-pointer rounded-xl px-3 py-2 hover:bg-subtle", i === active && "bg-subtle")}
                    data-cy="item-option"
                  >
                    <span className="block text-sm font-medium text-fg">{item.name}</span>
                    <span className="block text-xs text-fg-muted">{describe(item)}</span>
                  </li>
                ))}
              </ul>
              {showNew && (
                <p className="flex items-center gap-2 px-3 py-2 text-sm text-fg-muted">
                  <Plus className="size-4 shrink-0" aria-hidden />
                  <span className="min-w-0 break-words">“{typed}” will be added as a new item</span>
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </FieldShell>
  )
}
