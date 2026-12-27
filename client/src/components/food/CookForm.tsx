import { zodResolver } from "@hookform/resolvers/zod"
import { useRef, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { useAuth } from "../../contexts/AuthContext"
import { useCan } from "../../hooks/useCan"
import { useDebounce } from "../../hooks/useDebounce"
import { useCook, useRecipe } from "../../hooks/useFood"
import { useMeals } from "../../hooks/useMeals"
import { useUsedIngredients } from "../../hooks/useUsedIngredients"
import type { Meal } from "../../types/meal.types"
import { todayIn } from "../../utils/formatDate"
import { asText, countField, dayField, noteField } from "../../utils/formSchemas"
import { Button } from "../shared/Button"
import { Input, Select } from "../shared/Field"
import { Section, StickyActions } from "../shared/Layout"
import { EmptyState, QueryState, RowSkeletons } from "../shared/States"
import { UnsavedChangesGuard } from "../shared/UnsavedChangesGuard"
import { IngredientsUsed } from "./IngredientsUsed"

/** Mirrors the backend cookSchema. */
const portionsField = countField(1, 200)
const schema = z
  .object({ mealId: z.string(), name: z.string().trim().max(120, "Use at most 120 characters"), portions: portionsField, cookedOn: dayField, note: noteField(300) })
  .refine((v) => v.mealId || v.name.length >= 2, { message: "Say what you cooked", path: ["name"] })
type Values = z.input<typeof schema>

/** Records a pot and what went into it, which can come out of household stock. */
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
  const recipe = useRecipe(mealId, portionsField.safeParse(settled).data)
  const used = useUsedIngredients(mealId ? (recipe.data ?? []) : [])
  const [updateStock, setUpdateStock] = useState(true)
  // Amounts for an earlier number of portions must never be the ones saved.
  const working = Boolean(mealId) && (settled !== typed || recipe.fetching)

  const options = meals.items.map((m) => ({ value: m.id, label: m.name }))
  if (meal && !options.some((o) => o.value === meal.id)) options.unshift({ value: meal.id, label: meal.name })
  const mealField = register("mealId", {
    onChange: (e: { target: { value: string } }) => {
      const picked = meals.items.find((m) => m.id === e.target.value)
      if (picked) setValue("portions", asText(picked.servings), { shouldDirty: true, shouldValidate: true })
      used.startAgain()
    },
  })
  const save = ({ mealId: id, name, ...rest }: z.output<typeof schema>) => {
    const uses = used.read()
    if (!uses) return
    cook.run(
      { ...rest, ...(id ? { mealId: id } : { name }), uses, takeFromStock: managesStock && updateStock },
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
          <Input label="How many portions?" hint="Plates you expect from the pot" inputMode="numeric" autoComplete="off" {...register("portions", { onChange: used.rescale })} error={errors.portions?.message} data-cy="cook-portions" />
          <Input label="When?" type="date" max={todayIn(timeZone)} {...register("cookedOn")} error={errors.cookedOn?.message} data-cy="cook-date" />
        </div>
        <Input label="Note (optional)" placeholder="e.g. half is in the freezer" autoComplete="off" {...register("note")} error={errors.note?.message} data-cy="cook-note" />
      </div>
      <Section title="Ingredients used" description={mealId ? "Worked out from the recipe. Change what was different, and add anything else you put in." : "Add what you put in, if you want to keep it."} className="mt-8">
        <QueryState loading={working} error={mealId ? recipe.error : null} onRetry={recipe.refresh} skeleton={<RowSkeletons count={4} />}>
          <IngredientsUsed
            used={used}
            stock={managesStock ? { checked: updateStock, onChange: setUpdateStock, hint: "Takes out what you used of the things you have at home." } : null}
            empty={<EmptyState compact title="No ingredients yet" message={mealId ? "This recipe has none, or you took them all off." : "They're optional."} />}
          />
        </QueryState>
      </Section>
      <StickyActions>
        <Button type="submit" loading={cook.loading} disabled={working} data-cy="cook-save">
          Save
        </Button>
      </StickyActions>
      <UnsavedChangesGuard when={() => (isDirty || used.changed) && !saved.current} />
    </form>
  )
}
