import { Clock } from "lucide-react"
import { useState } from "react"
import { useStepPhoto } from "../../hooks/useMeals"
import type { MealStep } from "../../types/meal.types"
import { cn } from "../../utils/cn"
import { duration } from "../../utils/labels"
import { Checkbox } from "../shared/Field"
import { PhotoButton } from "../shared/PhotoButton"

/** One step to follow, ticked off once it's done. */
export function StepRow({ mealId, step, number, done, onDone }: { mealId: string; step: MealStep; number: number; done: boolean; onDone: (done: boolean) => void }) {
  const [open, setOpen] = useState(false)
  const { data, error } = useStepPhoto(mealId, step, open)
  return (
    <li className="flex items-start gap-3 p-4" data-cy="step">
      <Checkbox hideLabel label={`Step ${number} is done`} checked={done} onChange={(e) => onDone(e.target.checked)} data-cy="step-done" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-3 text-sm font-semibold text-fg-muted">
          Step {number}
          {step.minutes && (
            <span className="inline-flex items-center gap-1 font-normal">
              <Clock className="size-3.5" aria-hidden />
              {duration(step.minutes)}
            </span>
          )}
        </p>
        <p className={cn("mt-1 leading-relaxed break-words whitespace-pre-line", done ? "text-fg-muted line-through" : "text-fg")}>{step.text}</p>
      </div>
      {step.photo && (
        <PhotoButton
          thumbnail={step.photo.thumbnail}
          full={data?.data ?? null}
          error={error}
          title={`Step ${number}`}
          description={step.text}
          label={`See the photo of step ${number}`}
          open={open}
          onOpenChange={setOpen}
          className="size-20"
          data-cy="step-photo-open"
        />
      )}
    </li>
  )
}
