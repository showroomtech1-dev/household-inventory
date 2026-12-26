import type { Meal } from "../../types/meal.types"
import { formatQuantity } from "../../utils/units"
import { RowList, Section } from "../shared/Layout"

/** A meal to read, for someone who can't change it. */
export function MealDetails({ meal }: { meal: Meal }) {
  return (
    <div className="space-y-7">
      {meal.description && <p className="text-sm break-words whitespace-pre-line text-fg-muted">{meal.description}</p>}
      <Section title="Ingredients" description={`For ${meal.servings} ${meal.servings === 1 ? "serving" : "servings"}.`}>
        <RowList aria-label="Ingredients">
          {meal.ingredients.map((i) => (
            <li key={i.id} className="flex items-start justify-between gap-4 px-4 py-3 text-sm" data-cy="meal-ingredient">
              <span className="min-w-0">
                <span className="block font-semibold break-words">{i.name}</span>
                {i.note && <span className="block text-xs break-words whitespace-pre-line text-fg-muted">{i.note}</span>}
              </span>
              <span className="shrink-0 text-fg-muted">{formatQuantity(i.quantity, i.unit)}</span>
            </li>
          ))}
        </RowList>
      </Section>
    </div>
  )
}
