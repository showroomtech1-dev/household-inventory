import { CircleSlash2, CookingPot, Hourglass, Pencil, Trash2, Utensils } from "lucide-react"
import { useState } from "react"
import { useAuth } from "../../contexts/AuthContext"
import { useCan } from "../../hooks/useCan"
import { useFoodActions } from "../../hooks/useFood"
import type { CookedFood } from "../../types/food.types"
import { formatDay, relativeDay, toDay } from "../../utils/formatDate"
import { FOOD_LABELS, plural, STOCK_TONES } from "../../utils/labels"
import { Button, ButtonLink } from "../shared/Button"
import { Badge, ProgressBar } from "../shared/Display"
import { Jar } from "../shared/Jar"
import { Menu } from "../shared/Menu"
import { ConfirmDialog } from "../shared/Modal"
import { CorrectFoodDialog } from "./CorrectFoodDialog"

const lasted = (days: number) => (days < 1 ? "finished the same day" : `lasted ${plural(days, "day")}`)

/** One pot. Anyone at home can say they ate from it, or that it's done. */
export function FoodRow({ food }: { food: CookedFood }) {
  const { timeZone } = useAuth()
  const can = useCan()
  const { eat, flag, remove } = useFoodActions()
  const [dialog, setDialog] = useState<"correct" | "remove" | null>(null)
  const finished = food.status === "finished"
  const busy = eat.loading || flag.loading
  const cooked = relativeDay(food.cookedOn, timeZone)
  const days = food.finishedAt ? Math.round((Date.parse(toDay(food.finishedAt, timeZone)) - Date.parse(food.cookedOn)) / 86_400_000) : 0
  return (
    <li className="p-4" data-cy="food-row">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words text-fg">{food.name}</p>
          <p className="text-sm text-fg-muted">{finished ? `Cooked ${formatDay(food.cookedOn, "d MMM")}, ${lasted(days)}` : `Cooked ${/^\d/.test(cooked) ? cooked : cooked.toLowerCase()}`}</p>
          {food.note && <p className="mt-1 text-sm break-words whitespace-pre-line text-fg-muted">{food.note}</p>}
        </div>
        <Badge tone={STOCK_TONES[food.status]} icon={<Jar status={food.status} className="size-3.5 text-current" />}>
          {FOOD_LABELS[food.status]}
        </Badge>
        <div className="-mt-1.5 -mr-2">
          <Menu
            label={`Options for ${food.name}`}
            items={[
              food.status === "in_stock" && { label: "Almost finished", icon: <Hourglass aria-hidden />, onSelect: () => flag.run({ food, status: "running_low" }), "data-cy": "food-low" },
              { label: finished ? "Some is still left" : "Change what's left", icon: <Pencil aria-hidden />, onSelect: () => setDialog("correct"), "data-cy": "food-correct" },
              can("food.manage") && { label: "Remove", icon: <Trash2 aria-hidden />, destructive: true, onSelect: () => setDialog("remove"), "data-cy": "food-remove" },
            ]}
          />
        </div>
      </div>
      {finished ? (
        food.mealId && (
          <ButtonLink to={`/meals/cooked/new?meal=${food.mealId}`} variant="secondary" size="sm" className="mt-3" icon={<CookingPot className="size-4" aria-hidden />} data-cy="food-again">
            Cooked it again
          </ButtonLink>
        )
      ) : (
        <>
          <div className="mt-3 flex items-center gap-3">
            <ProgressBar value={food.portionsLeft} max={food.portions} label={`Portions of ${food.name} left`} className="flex-1" />
            <span className="shrink-0 text-sm text-fg-muted">
              <strong className="font-semibold text-fg">{food.portionsLeft}</strong> of {plural(food.portions, "portion")} left
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2.5 max-sm:*:flex-1">
            <Button
              size="sm"
              variant="secondary"
              loading={eat.loading}
              disabled={busy}
              onClick={() => eat.run({ food, portions: 1 })}
              icon={<Utensils className="size-4" aria-hidden />}
              aria-label={`Ate a portion of ${food.name}`}
              data-cy="food-eat"
            >
              Ate a portion
            </Button>
            <Button
              size="sm"
              variant="secondary"
              loading={flag.loading}
              disabled={busy}
              onClick={() => flag.run({ food, status: "finished" })}
              icon={<CircleSlash2 className="size-4" aria-hidden />}
              aria-label={`${food.name} is finished`}
              data-cy="food-finish"
            >
              It's finished
            </Button>
          </div>
        </>
      )}
      <CorrectFoodDialog food={dialog === "correct" ? food : null} onClose={() => setDialog(null)} />
      <ConfirmDialog
        open={dialog === "remove"}
        title={`Remove ${food.name}?`}
        message="Use this if it was added by mistake. Ingredients already taken out of your household stock aren't put back."
        confirmLabel="Remove"
        destructive
        loading={remove.loading}
        onCancel={() => setDialog(null)}
        onConfirm={() => remove.run(food.id, { onSuccess: () => setDialog(null) })}
      />
    </li>
  )
}
