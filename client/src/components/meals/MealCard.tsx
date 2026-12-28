import { Heart } from "lucide-react"
import { memo } from "react"
import { Link } from "react-router-dom"
import type { MealListItem } from "../../types/meal.types"
import { cn } from "../../utils/cn"
import { relative } from "../../utils/formatDate"
import { plural } from "../../utils/labels"
import { Tick } from "../lists/ListItemRow"
import { IconButton } from "../shared/Button"

interface Props {
  meal: MealListItem
  picked: boolean
  /** Planning meals makes a list, so it needs someone who manages them. */
  canPlan: boolean
  canEdit: boolean
  onPick: (id: string, picked: boolean) => void
  onFavourite: (meal: MealListItem) => void
}
export const MealCard = memo(({ meal, picked, canPlan, canEdit, onPick, onFavourite }: Props) => {
  const more = meal.ingredientCount - meal.ingredientNames.length
  return (
    <li className={cn("flex flex-col rounded-2xl border bg-surface p-2 shadow-card transition-colors", picked ? "border-brand" : "border-line")} data-cy="meal-card">
      <div className={cn("flex items-start", !canPlan && "pl-3")}>
        {canPlan && <Tick checked={picked} label={`Choose ${meal.name} for a shopping list`} onChange={(v) => onPick(meal.id, v)} />}
        <Link to={`/meals/${meal.id}`} className="group min-w-0 flex-1 py-2.5" data-cy="meal-open">
          <h2 className="font-display text-lg leading-snug font-semibold break-words group-hover:text-link">{meal.name}</h2>
          <p className="text-sm text-fg-muted">
            Serves {meal.servings}, {plural(meal.ingredientCount, "ingredient")}
            {meal.stepCount > 0 && `, ${plural(meal.stepCount, "step")}`}
          </p>
        </Link>
        {canEdit && (
          <IconButton label={meal.isFavourite ? `Remove ${meal.name} from favourites` : `Add ${meal.name} to favourites`} aria-pressed={meal.isFavourite} onClick={() => onFavourite(meal)} className="mt-1" data-cy="meal-favourite">
            <Heart className={cn("size-5", meal.isFavourite && "fill-brand text-brand")} aria-hidden />
          </IconButton>
        )}
      </div>
      <p className="px-3 pt-1 pb-2.5 text-sm text-fg-muted">
        {meal.ingredientNames.join(", ")}
        {more > 0 && ` and ${more} more`}
      </p>
      {meal.lastPlannedAt && <p className="mt-auto px-3 pb-2.5 text-xs text-fg-subtle">Last planned {relative(meal.lastPlannedAt)}</p>}
    </li>
  )
})
MealCard.displayName = "MealCard"
