import { zodResolver } from "@hookform/resolvers/zod"
import { Plus, Trash2 } from "lucide-react"
import { useRef, useState } from "react"
import { Controller, FormProvider, useFieldArray, useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { useFrequentIngredients } from "../../hooks/useInsights"
import { useMealActions } from "../../hooks/useMeals"
import type { Meal } from "../../types/meal.types"
import { type AiMarks, rowKey, rowValue } from "../../utils/aiDraft"
import { amountField, asText, countField, itemField, nameField, noteField, toNumber, unitField } from "../../utils/formSchemas"
import { stepsField, stepValues } from "../../utils/mealSteps"
import { AmountHelp } from "../ai/AmountHelp"
import { AiFieldMark } from "../ai/AiFieldMark"
import { MealAssistant } from "../ai/MealAssistant"
import { Button, IconButton } from "../shared/Button"
import { Checkbox, Input, Textarea } from "../shared/Field"
import { ItemPicker } from "../shared/ItemPicker"
import { Section, StickyActions } from "../shared/Layout"
import { UnitSelect } from "../shared/Pickers"
import { UnsavedChangesGuard } from "../shared/UnsavedChangesGuard"
import { StepsEditor } from "./StepsEditor"

/** Mirrors the backend createMealSchema. */
const schema = z.object({
  name: nameField(2, 120),
  description: noteField(1000),
  servings: countField(1, 200),
  isFavourite: z.boolean(),
  ingredients: z
    .array(z.object({ item: itemField, quantity: amountField, unit: unitField, note: noteField(200) }))
    .min(1, "Add at least one ingredient")
    .max(60, "Use at most 60 ingredients"),
  steps: stepsField,
})
type Values = z.input<typeof schema>
const BLANK: Values["ingredients"][number] = { item: { name: "" }, quantity: "", unit: "piece", note: "" }

const start = (meal: Meal | null): Values => ({
  name: meal?.name ?? "",
  description: meal?.description ?? "",
  servings: asText(meal?.servings ?? 4),
  isFavourite: meal?.isFavourite ?? false,
  ingredients: meal ? meal.ingredients.map((i) => ({ item: { itemId: i.itemId, name: i.name }, quantity: asText(i.quantity), unit: i.unit, note: i.note ?? "" })) : [BLANK],
  steps: stepValues(meal),
})

export function MealForm({ meal, onSaved }: { meal: Meal | null; onSaved: () => void }) {
  const { save } = useMealActions()
  const { data: frequent } = useFrequentIngredients()
  const saved = useRef(false)
  const form = useForm<Values, unknown, z.output<typeof schema>>({ resolver: zodResolver(schema), defaultValues: start(meal) })
  const { register, control, handleSubmit, formState, getValues, setValue } = form
  /** How many photos are still being shrunk. */
  const [preparing, setPreparing] = useState(0)
  const { errors, isDirty } = formState
  const { fields, append, remove, replace } = useFieldArray({ control, name: "ingredients" })
  const used = useWatch({ control, name: "ingredients" })
  const [name, servings, description] = useWatch({ control, name: ["name", "servings", "description"] })
  const [marks, setMarks] = useState<AiMarks>({})
  const suggestions = (frequent ?? []).filter((f) => !used.some((u) => u.item.itemId === f.itemId)).slice(0, 8)
  const submit = (v: z.output<typeof schema>) => {
    const steps = v.steps.filter((s) => s.text)
    const input = {
      ...v,
      steps: steps.map(({ stepId, text, minutes }) => ({ id: stepId, text, minutes })),
      ingredients: v.ingredients.map(({ item, ...rest }) => ({ ...(item.itemId ? { itemId: item.itemId } : { name: item.name }), ...rest })),
    }
    save.run(
      { id: meal?.id, input, photos: steps.map((s) => s.photo) },
      {
        onSuccess: () => {
          saved.current = true
          onSaved()
        },
      },
    )
  }
  const fill = (v: Omit<Values, "steps">) => {
    for (const field of ["name", "servings", "description"] as const) setValue(field, v[field], { shouldDirty: true, shouldValidate: Boolean(v[field]) })
    replace(v.ingredients)
  }
  const addFrequent = (f: (typeof suggestions)[number]) => {
    const row = { item: { itemId: f.itemId, name: f.name }, quantity: asText(f.quantity), unit: f.unit, note: "" }
    // Fill the empty first row rather than leaving it behind.
    if (used.length === 1 && !used[0].item.name) replace([row])
    else append(row, { shouldFocus: false })
  }
  return (
    <form onSubmit={(e) => void handleSubmit(submit)(e)} noValidate>
      <MealAssistant read={getValues} fill={fill} marks={marks} onMarks={setMarks} />
      <div className="space-y-4">
        <div>
          <Input label="Meal name" placeholder="e.g. Jollof rice" {...register("name")} error={errors.name?.message} data-cy="meal-name" />
          <AiFieldMark mark={marks.name} value={name} />
        </div>
        <div>
          {/* Top-aligned, with the checkbox level with the input, so the hint and any error don't push it down. */}
          <div className="grid items-start gap-4 sm:grid-cols-[11rem_1fr]">
            <Input label="Serves" hint="Portions, leftovers included" inputMode="numeric" {...register("servings")} error={errors.servings?.message} data-cy="meal-servings" />
            <Checkbox label="Favourite" className="sm:mt-8" {...register("isFavourite")} data-cy="meal-is-favourite" />
          </div>
          <AiFieldMark mark={marks.servings} value={servings} />
        </div>
        <div>
          <Textarea label="Notes (optional)" rows={2} placeholder="Anything to remember" {...register("description")} error={errors.description?.message} data-cy="meal-description" />
          <AiFieldMark mark={marks.description} value={description} />
        </div>
      </div>
      <Section title="Ingredients" description="Your usual amounts. You can change them each time you shop." className="mt-8">
        {suggestions.length > 0 && (
          <div className="mb-4">
            <p className="mb-2 text-sm text-fg-muted">You buy these often:</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((f) => (
                <button
                  key={f.itemId}
                  type="button"
                  onClick={() => addFrequent(f)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 text-sm font-medium hover:bg-subtle"
                  data-cy="frequent-ingredient"
                >
                  <Plus className="size-3.5" aria-hidden />
                  {f.name}
                </button>
              ))}
            </div>
          </div>
        )}
        <ul className="space-y-3">
          {fields.map((f, i) => {
            const error = errors.ingredients?.[i]
            return (
              <li key={f.id} className="rounded-2xl border border-line bg-surface p-4 shadow-card" data-cy="ingredient-row">
                <div className="grid grid-cols-[1fr_1fr_auto] items-start gap-2.5 md:grid-cols-[minmax(0,1fr)_6rem_8rem_auto]">
                  <Controller
                    control={control}
                    name={`ingredients.${i}.item`}
                    render={({ field }) => (
                      <ItemPicker
                        label="Ingredient"
                        className="col-span-3 md:col-span-1"
                        value={field.value}
                        error={error?.item?.message ?? error?.item?.name?.message ?? error?.item?.root?.message}
                        onChange={(value, known) => {
                          field.onChange(value)
                          if (known) setValue(`ingredients.${i}.unit`, known.defaultUnit)
                        }}
                        data-cy="ingredient-name"
                      />
                    )}
                  />
                  <Input label="How many" inputMode="decimal" autoComplete="off" {...register(`ingredients.${i}.quantity`)} error={error?.quantity?.message} data-cy="ingredient-quantity" />
                  <UnitSelect {...register(`ingredients.${i}.unit`)} error={error?.unit?.message} data-cy="ingredient-unit" />
                  <IconButton label="Remove ingredient" className="mt-7" disabled={fields.length === 1} onClick={() => remove(i)} data-cy="ingredient-remove">
                    <Trash2 className="size-5" aria-hidden />
                  </IconButton>
                  <Textarea label="Note (optional)" rows={2} className="col-span-full [&_textarea]:field-sizing-content [&_textarea]:min-h-11" {...register(`ingredients.${i}.note`)} error={error?.note?.message} data-cy="ingredient-note" />
                </div>
                {used[i] && !(toNumber(used[i].quantity) > 0) && (
                  <AmountHelp
                    name={used[i].item.name}
                    onPick={(quantity, unit) => {
                      setValue(`ingredients.${i}.quantity`, asText(quantity), { shouldDirty: true, shouldValidate: true })
                      setValue(`ingredients.${i}.unit`, unit, { shouldDirty: true, shouldValidate: true })
                    }}
                  />
                )}
                {used[i] && <AiFieldMark mark={marks[rowKey(used[i])]} value={rowValue(used[i])} />}
              </li>
            )
          })}
        </ul>
        {errors.ingredients?.root?.message && (
          <p role="alert" className="mt-2 text-sm font-medium text-danger">
            {errors.ingredients.root.message}
          </p>
        )}
        <Button variant="secondary" className="mt-3 w-full sm:w-auto" onClick={() => append(BLANK)} icon={<Plus className="size-4.5" aria-hidden />} data-cy="ingredient-add">
          Add ingredient
        </Button>
      </Section>
      <FormProvider {...form}>
        <StepsEditor onBusy={(busy) => setPreparing((n) => n + (busy ? 1 : -1))} />
      </FormProvider>
      <StickyActions>
        <Button type="submit" loading={save.loading} disabled={preparing > 0} data-cy="meal-save">
          {meal ? "Save changes" : "Save meal"}
        </Button>
      </StickyActions>
      <UnsavedChangesGuard when={() => isDirty && !saved.current} />
    </form>
  )
}
