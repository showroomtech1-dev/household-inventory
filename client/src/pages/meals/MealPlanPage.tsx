import { Minus, Plus } from "lucide-react"
import { useCallback, useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { PlanRow, type PlanChoice } from "../../components/meals/PlanRow"
import { Alert } from "../../components/shared/Alert"
import { Button, ButtonLink, IconButton } from "../../components/shared/Button"
import { Select } from "../../components/shared/Field"
import { Page, PageHeader, RowList, Section, StickyActions } from "../../components/shared/Layout"
import { EmptyState, QueryState } from "../../components/shared/States"
import { useToast } from "../../contexts/ToastContext"
import { useLists } from "../../hooks/useLists"
import { useGenerateList, useMealPlan, useMeals } from "../../hooks/useMeals"
import type { MealPick, PlannedIngredient } from "../../types/meal.types"
import { amountField } from "../../utils/formSchemas"
import { plural } from "../../utils/labels"

const rowKey = (p: PlannedIngredient) => `${p.itemId}:${p.unit}`
const suggested = (p: PlannedIngredient): PlanChoice => ({ buy: p.toBuy > 0, quantity: String(p.toBuy || p.needed), unit: p.unit })
const NEW_LIST = "new"

function Servings({ name, value, onChange }: { name: string; value: number; onChange: (n: number) => void }) {
  return (
    <li className="flex items-center gap-2 py-2 pr-2 pl-4">
      <span className="min-w-0 flex-1 text-sm font-semibold">{name}</span>
      <IconButton label={`Fewer servings of ${name}`} disabled={value <= 1} onClick={() => onChange(value - 1)} data-cy="servings-less">
        <Minus className="size-4" aria-hidden />
      </IconButton>
      <span className="w-20 text-center text-sm" aria-live="polite">
        {plural(value, "serving")}
      </span>
      <IconButton label={`More servings of ${name}`} disabled={value >= 200} onClick={() => onChange(value + 1)} data-cy="servings-more">
        <Plus className="size-4" aria-hidden />
      </IconButton>
    </li>
  )
}

/** Several meals become one list: duplicates merged, stock at home taken off, and every amount still yours to change. */
export default function MealPlanPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { notify } = useToast()
  const ids = useMemo(() => [...new Set((params.get("meals") ?? "").split(",").filter(Boolean))].slice(0, 20), [params])
  const [servings, setServings] = useState<Record<string, number>>({})
  const picks: MealPick[] = ids.map((mealId) => ({ mealId, servings: servings[mealId] }))
  const plan = useMealPlan(picks)
  const meals = useMeals({}, 100)
  const lists = useLists("active")
  const generate = useGenerateList()
  /** Only what the person changed; the rest follows the plan. */
  const [changes, setChanges] = useState<Record<string, PlanChoice>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [target, setTarget] = useState<string | null>(null)
  const listId = target ?? lists.items[0]?.id ?? NEW_LIST

  const onChange = useCallback((row: PlannedIngredient, choice: PlanChoice) => setChanges((c) => ({ ...c, [rowKey(row)]: choice })), [])
  const changeServings = (id: string, n: number) => {
    setServings((s) => ({ ...s, [id]: n }))
    setChanges({})
  }
  const rows = plan.data ?? []
  const choiceOf = (p: PlannedIngredient) => changes[rowKey(p)] ?? suggested(p)
  const buying = rows.filter((p) => choiceOf(p).buy)

  const save = () => {
    const found: Record<string, string> = {}
    const items = buying.map((p) => {
      const { quantity, unit } = choiceOf(p)
      const parsed = amountField.safeParse(quantity)
      if (!parsed.success) found[rowKey(p)] = parsed.error.issues[0].message
      return { itemId: p.itemId, quantity: parsed.data ?? 0, unit }
    })
    setErrors(found)
    if (Object.keys(found).length) return
    generate.run(
      { meals: picks, items, ...(listId === NEW_LIST ? { newList: {} } : { listId }) },
      {
        onSuccess: (r) => {
          notify(`${plural(r.added, "item")} added${r.merged ? `, ${r.merged} already there and increased` : ""}`)
          if (r.listId) void navigate(`/lists/${r.listId}`)
        },
      },
    )
  }

  if (!ids.length)
    return (
      <Page narrow>
        <PageHeader back={{ to: "/meals", label: "Meals" }} title="What to buy" />
        <EmptyState title="No meals chosen" message="Tick the meals you want to cook first." action={<ButtonLink to="/meals">Choose meals</ButtonLink>} />
      </Page>
    )
  return (
    <Page narrow>
      <PageHeader back={{ to: "/meals", label: "Meals" }} title="What to buy" description="Worked out from your meals and what's at home. Change anything before it goes on a list." />
      <div className="space-y-7">
        <Section title={plural(ids.length, "meal")}>
          <RowList aria-label="Meals">
            {ids.map((id) => {
              const meal = meals.items.find((m) => m.id === id)
              return meal && <Servings key={id} name={meal.name} value={servings[id] ?? meal.servings} onChange={(n) => changeServings(id, n)} />
            })}
          </RowList>
        </Section>
        <Section title="Ingredients">
          <QueryState loading={plan.loading} error={plan.error} onRetry={plan.refresh} stale={plan.fetching} empty={!rows.length} emptyState={<EmptyState compact title="No ingredients" message="These meals have nothing in them yet." />}>
            <RowList aria-label="Ingredients">
              {rows.map((p) => (
                <PlanRow key={rowKey(p)} row={p} choice={choiceOf(p)} error={errors[rowKey(p)]} onChange={onChange} />
              ))}
            </RowList>
            {rows.some((p) => p.state === "check") && <Alert className="mt-3">Some items are kept in a unit that can't be compared with the recipe, such as a bottle against litres. Have a look at home before you decide.</Alert>}
          </QueryState>
        </Section>
        <Select label="Put them on" value={listId} onChange={(e) => setTarget(e.target.value)} options={[...lists.items.map((l) => ({ value: l.id, label: l.name })), { value: NEW_LIST, label: "A new shopping list" }]} data-cy="plan-list" />
      </div>
      <StickyActions>
        <Button loading={generate.loading} disabled={!buying.length || plan.loading} onClick={save} data-cy="plan-save">
          {buying.length ? `Add ${plural(buying.length, "item")} to list` : "Nothing to buy"}
        </Button>
      </StickyActions>
    </Page>
  )
}
