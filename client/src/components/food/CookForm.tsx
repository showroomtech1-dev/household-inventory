import { zodResolver } from "@hookform/resolvers/zod"
import { useRef, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { useAuth } from "../../contexts/AuthContext"
import { useCan } from "../../hooks/useCan"
import { useDebounce } from "../../hooks/useDebounce"
import { useCook, useIngredientUses } from "../../hooks/useFood"
import { useMeals } from "../../hooks/useMeals"
import type { Meal } from "../../types/meal.types"
import { todayIn } from "../../utils/formatDate"
import { amountField, asText, countField, dayField, noteField } from "../../utils/formSchemas"
import { Button } from "../shared/Button"
import { Input, Select } from "../shared/Field"
import { RowList, Section, StickyActions } from "../shared/Layout"
import { EmptyState, QueryState, RowSkeletons } from "../shared/States"
import { UnsavedChangesGuard } from "../shared/UnsavedChangesGuard"
import { suggestedUse, UseRow, type UseChoice } from "./UseRow"

/** Mirrors the backend cookSchema. */
const portionsField = countField(1, 200)
const schema = z
  .object({ mealId: z.string(), name: z.string().trim().max(120, "Use at most 120 characters"), portions: portionsField, cookedOn: dayField, note: noteField(300) })
  .refine((v) => v.mealId || v.name.length >= 2, { message: "Say what you cooked", path: ["name"] })
type Values = z.input<typeof schema>

/** Records a pot, and offers to take what went into it out of household stock. */
export function CookForm({ meal, onSaved }: { meal: Meal | null; onSaved: () => void }) {
  const { timeZone } = useAuth()
  const managesStock = useCan()("inventory.manage")
  const cook = useCook()
  const meals = useMeals({}, 100)
  const saved = useRef(false)
  const { register, control, handleSubmit, formState, setValue } = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { mealId: meal?.id ?? "", name: "", portions: asText(meal?.servings), cookedOn: todayIn(timeZone), note: "" },
  })
  const { errors, isDirty } = formState
  const [mealId, typed] = useWatch({ control, name: ["mealId", "portions"] })
  const settled = useDebounce(typed)
  const uses = useIngredientUses(mealId, portionsField.safeParse(settled).data, managesStock)
  /** Only what the person changed; the rest follows the recipe. */
  const [changes, setChanges] = useState<Record<string, UseChoice>>({})
  const [amountErrors, setAmountErrors] = useState<Record<string, string>>({})
  // Amounts for an earlier number of portions must never be the ones taken out.
  const working = managesStock && Boolean(mealId) && (settled !== typed || uses.fetching)
  const rows = managesStock && mealId ? (uses.data ?? []) : []
  const choiceOf = (row: (typeof rows)[number]) => changes[row.itemId] ?? suggestedUse(row)
  const taking = rows.filter((r) => r.atHome && choiceOf(r).take)

  const options = meals.items.map((m) => ({ value: m.id, label: m.name }))
  if (meal && !options.some((o) => o.value === meal.id)) options.unshift({ value: meal.id, label: meal.name })
  const startAgain = () => {
    setChanges({})
    setAmountErrors({})
  }
  const mealField = register("mealId", {
    onChange: (e: { target: { value: string } }) => {
      const picked = meals.items.find((m) => m.id === e.target.value)
      if (picked) setValue("portions", asText(picked.servings), { shouldDirty: true, shouldValidate: true })
      startAgain()
    },
  })
  const save = ({ mealId: id, name, ...rest }: z.output<typeof schema>) => {
    const found: Record<string, string> = {}
    const chosen = taking.map((r) => {
      const { quantity, unit } = choiceOf(r)
      const parsed = amountField.safeParse(quantity)
      if (!parsed.success) found[r.itemId] = parsed.error.issues[0].message
      return { itemId: r.itemId, quantity: parsed.data ?? 0, unit }
    })
    setAmountErrors(found)
    if (Object.keys(found).length) return
    cook.run(
      { ...rest, ...(id ? { mealId: id } : { name }), uses: chosen },
      {
        onSuccess: () => {
          saved.current = true
          onSaved()
        },
      },
    )
  }
  return (
    <form onSubmit={(e) => void handleSubmit(save)(e)} noValidate>
      <div className="space-y-4">
        <Select label="Which meal?" options={options} placeholder="Something else" {...mealField} data-cy="cook-meal" />
        {!mealId && <Input label="What is it called?" placeholder="e.g. Pepper soup" autoComplete="off" {...register("name")} error={errors.name?.message} data-cy="cook-name" />}
        <div className="grid grid-cols-2 items-start gap-3">
          <Input label="How many portions?" hint="Plates you expect from the pot" inputMode="numeric" autoComplete="off" {...register("portions", { onChange: startAgain })} error={errors.portions?.message} data-cy="cook-portions" />
          <Input label="When?" type="date" max={todayIn(timeZone)} {...register("cookedOn")} error={errors.cookedOn?.message} data-cy="cook-date" />
        </div>
        <Input label="Note (optional)" placeholder="e.g. half is in the freezer" autoComplete="off" {...register("note")} error={errors.note?.message} data-cy="cook-note" />
      </div>
      {managesStock && mealId && (
        <Section title="Take from household stock" description="Worked out from the recipe. Change anything that's different, or untick it to leave your stock alone." className="mt-8">
          <QueryState
            loading={working}
            error={uses.error}
            onRetry={uses.refresh}
            skeleton={<RowSkeletons count={4} />}
            empty={!rows.length}
            emptyState={<EmptyState compact title="No ingredients" message="This meal has nothing in it yet, so your stock stays as it is." />}
          >
            <RowList aria-label="Ingredients used">
              {rows.map((r) => (
                <UseRow key={r.itemId} row={r} choice={choiceOf(r)} error={amountErrors[r.itemId]} onChange={(choice) => setChanges((c) => ({ ...c, [r.itemId]: choice }))} />
              ))}
            </RowList>
          </QueryState>
        </Section>
      )}
      <StickyActions>
        <Button type="submit" loading={cook.loading} disabled={working} data-cy="cook-save">
          {taking.length ? "Save and update stock" : "Save"}
        </Button>
      </StickyActions>
      <UnsavedChangesGuard when={() => (isDirty || Object.keys(changes).length > 0) && !saved.current} />
    </form>
  )
}
