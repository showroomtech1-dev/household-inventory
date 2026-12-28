import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import { useEffect, useRef } from "react"
import { Controller, useFieldArray, useFormContext } from "react-hook-form"
import { useLocation } from "react-router-dom"
import { MAX_STEPS, newStep, pastedSteps, type StepValues } from "../../utils/mealSteps"
import { Button, IconButton } from "../shared/Button"
import { Input, Textarea } from "../shared/Field"
import { Section } from "../shared/Layout"
import { PhotoField } from "../shared/PhotoField"

/** How the meal is made. Part of the meal's form, so it is saved with it. */
export function StepsEditor({ onBusy }: { onBusy: (busy: boolean) => void }) {
  const { control, register, getValues, setValue, formState } = useFormContext<{ steps: StepValues[] }>()
  const { fields, append, insert, remove, move } = useFieldArray({ control, name: "steps" })
  const errors = formState.errors.steps
  const top = useRef<HTMLDivElement>(null)
  // "Write the steps" on another page leads straight here.
  const asked = useLocation().hash === "#steps"
  useEffect(() => {
    if (asked) top.current?.scrollIntoView({ block: "start" })
  }, [asked])
  const paste = (i: number, text: string): boolean => {
    const steps = getValues(`steps.${i}.text`).trim() ? null : pastedSteps(text)?.slice(0, MAX_STEPS - fields.length + 1)
    if (!steps) return false
    setValue(`steps.${i}.text`, steps[0], { shouldDirty: true, shouldValidate: true })
    if (steps.length > 1) insert(i + 1, steps.slice(1).map(newStep), { shouldFocus: false })
    return true
  }
  return (
    <div ref={top} className="scroll-mt-20">
      <Section title="How to make it (optional)" description="Write each step, so anyone at home can make it the same way. You can paste a whole method too: each line becomes a step." className="mt-8">
        {fields.length > 0 && (
          <ol className="mb-3 space-y-3">
            {fields.map((f, i) => {
              const error = errors?.[i]
              return (
                <li key={f.id} className="rounded-2xl border border-line bg-surface p-4 shadow-card" data-cy="step-row">
                  <div className="mb-1 flex items-center">
                    <p className="flex-1 text-sm font-semibold text-fg">Step {i + 1}</p>
                    <IconButton label={`Move step ${i + 1} up`} disabled={i === 0} onClick={() => move(i, i - 1)} data-cy="step-up">
                      <ArrowUp className="size-4.5" aria-hidden />
                    </IconButton>
                    <IconButton label={`Move step ${i + 1} down`} disabled={i === fields.length - 1} onClick={() => move(i, i + 1)} data-cy="step-down">
                      <ArrowDown className="size-4.5" aria-hidden />
                    </IconButton>
                    <IconButton label={`Remove step ${i + 1}`} className="-mr-2" onClick={() => remove(i)} data-cy="step-remove">
                      <Trash2 className="size-4.5" aria-hidden />
                    </IconButton>
                  </div>
                  <Textarea
                    hideLabel
                    label={`What to do in step ${i + 1}`}
                    rows={2}
                    placeholder={i === 0 ? "e.g. Wash and slice the leaves" : "What happens next?"}
                    className="[&_textarea]:field-sizing-content"
                    {...register(`steps.${i}.text`)}
                    onPaste={(e) => {
                      if (paste(i, e.clipboardData.getData("text"))) e.preventDefault()
                    }}
                    error={error?.text?.message}
                    data-cy="step-text"
                  />
                  <div className="mt-3 grid items-start gap-3 sm:grid-cols-[9rem_1fr] sm:gap-5">
                    <Input label="Minutes (optional)" inputMode="numeric" autoComplete="off" {...register(`steps.${i}.minutes`)} error={error?.minutes?.message} data-cy="step-minutes" />
                    <Controller
                      control={control}
                      name={`steps.${i}.photo`}
                      render={({ field }) => <PhotoField value={field.value} saved={getValues(`steps.${i}.savedPhoto`)} onChange={field.onChange} onBusy={onBusy} data-cy="step-photo" />}
                    />
                  </div>
                </li>
              )
            })}
          </ol>
        )}
        <Button
          variant="secondary"
          className="w-full sm:w-auto"
          disabled={fields.length >= MAX_STEPS}
          onClick={() => append(newStep(), { focusName: `steps.${fields.length}.text` })}
          icon={<Plus className="size-4.5" aria-hidden />}
          data-cy="step-add"
        >
          {fields.length ? "Add the next step" : "Add the first step"}
        </Button>
      </Section>
    </div>
  )
}
