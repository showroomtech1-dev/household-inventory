import { zodResolver } from "@hookform/resolvers/zod"
import { BookOpen } from "lucide-react"
import { useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useAuth } from "../../contexts/AuthContext"
import { useCan } from "../../hooks/useCan"
import { useEditFood, useRecipe } from "../../hooks/useFood"
import { useUsedIngredients } from "../../hooks/useUsedIngredients"
import type { CookedFood } from "../../types/food.types"
import { todayIn } from "../../utils/formatDate"
import { asText, countField, dayField, nameField, noteField } from "../../utils/formSchemas"
import { Button } from "../shared/Button"
import { Input } from "../shared/Field"
import { Section, StickyActions } from "../shared/Layout"
import { EmptyState } from "../shared/States"
import { UnsavedChangesGuard } from "../shared/UnsavedChangesGuard"
import { IngredientsUsed } from "./IngredientsUsed"

/** Mirrors the backend correctFoodSchema. */
const schema = z
  .object({ name: nameField(2, 120), portions: countField(1, 200), portionsLeft: countField(0, 200), cookedOn: dayField, note: noteField(300) })
  .refine((v) => v.portionsLeft <= v.portions, { message: "This can't be more than you cooked", path: ["portionsLeft"] })

export function EditFoodForm({ food, onSaved }: { food: CookedFood; onSaved: () => void }) {
  const { timeZone } = useAuth()
  const managesStock = useCan()("inventory.manage")
  const edit = useEditFood()
  const saved = useRef(false)
  const used = useUsedIngredients(food.ingredients)
  const [updateStock, setUpdateStock] = useState(true)
  // Food recorded before ingredients were kept can start from its recipe.
  const recipe = useRecipe(food.mealId ?? "", food.portions, !food.ingredients.length)
  const { register, handleSubmit, formState } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: food.name, portions: asText(food.portions), portionsLeft: asText(food.portionsLeft), cookedOn: food.cookedOn, note: food.note ?? "" },
  })
  const { errors, isDirty } = formState
  const save = (v: z.output<typeof schema>) => {
    const uses = used.read()
    if (!uses) return
    edit.run(
      { id: food.id, input: { ...v, uses, takeFromStock: managesStock && updateStock } },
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
        <Input label="Name" autoComplete="off" {...register("name")} error={errors.name?.message} data-cy="food-name" />
        <div className="grid grid-cols-2 items-start gap-3">
          <Input label="Portions left" inputMode="numeric" autoComplete="off" {...register("portionsLeft")} error={errors.portionsLeft?.message} data-cy="food-left" />
          <Input label="Portions cooked" inputMode="numeric" autoComplete="off" {...register("portions")} error={errors.portions?.message} data-cy="food-portions" />
        </div>
        <Input label="Cooked on" type="date" max={todayIn(timeZone)} {...register("cookedOn")} error={errors.cookedOn?.message} data-cy="food-date" />
        <Input label="Note (optional)" autoComplete="off" {...register("note")} error={errors.note?.message} data-cy="food-note" />
      </div>
      <Section title="Ingredients used" description="Change an amount, take something off, or add anything else you put in." className="mt-8">
        <IngredientsUsed
          used={used}
          stock={managesStock ? { checked: updateStock, onChange: setUpdateStock, hint: "Takes out what you add, and puts back what you take off or reduce." } : null}
          empty={
            <EmptyState
              compact
              title="No ingredients listed"
              message="Add what went into this pot."
              action={
                recipe.data?.length ? (
                  <Button size="sm" variant="secondary" onClick={() => used.addAll(recipe.data ?? [])} icon={<BookOpen className="size-4" aria-hidden />} data-cy="used-from-recipe">
                    Start from the recipe
                  </Button>
                ) : undefined
              }
            />
          }
        />
      </Section>
      <StickyActions>
        <Button type="submit" loading={edit.loading} data-cy="food-save">
          Save
        </Button>
      </StickyActions>
      <UnsavedChangesGuard when={() => (isDirty || used.changed) && !saved.current} />
    </form>
  )
}
