import { CookingPot, ListOrdered, ShoppingBasket, Trash2 } from "lucide-react"
import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { MealDetails } from "../../components/meals/MealDetails"
import { MealForm } from "../../components/meals/MealForm"
import { Button, ButtonLink } from "../../components/shared/Button"
import { Page, PageHeader } from "../../components/shared/Layout"
import { ConfirmDialog } from "../../components/shared/Modal"
import { ErrorState, Spinner } from "../../components/shared/States"
import { useCan } from "../../hooks/useCan"
import { useMeal, useMealActions } from "../../hooks/useMeals"

/** Creating a meal and editing one are the same screen. */
export default function MealFormPage() {
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const { data: meal, loading, error, refresh } = useMeal(id)
  const { remove } = useMealActions()
  const [deleting, setDeleting] = useState(false)
  const canEdit = useCan()("meal.manage")
  const back = { to: "/meals", label: "Meals" }
  if (loading) return <Spinner />
  if (id && !meal && !remove.loading)
    return (
      <Page narrow>
        <ErrorState message={error ?? "This meal was deleted."} onRetry={refresh} />
      </Page>
    )
  return (
    <Page narrow>
      <PageHeader
        back={back}
        title={meal ? meal.name : "New meal"}
        description={meal && meal.timesPlanned > 0 ? `Planned ${meal.timesPlanned} ${meal.timesPlanned === 1 ? "time" : "times"}` : undefined}
        actions={
          meal && (
            <>
              {(meal.steps.length > 0 || !canEdit) && (
                <ButtonLink to={`/meals/${meal.id}/steps`} variant="secondary" icon={<ListOrdered className="size-4.5" aria-hidden />} data-cy="meal-steps">
                  How to make it
                </ButtonLink>
              )}
              <ButtonLink to={`/meals/cooked/new?meal=${meal.id}`} variant="secondary" icon={<CookingPot className="size-4.5" aria-hidden />} data-cy="meal-cooked">
                I cooked this
              </ButtonLink>
              {canEdit && (
                <>
                  <ButtonLink to={`/meals/plan?meals=${meal.id}`} variant="accent" icon={<ShoppingBasket className="size-4.5" aria-hidden />} data-cy="meal-shop">
                    Shop for this
                  </ButtonLink>
                  <Button variant="ghost" onClick={() => setDeleting(true)} icon={<Trash2 className="size-4.5" aria-hidden />} data-cy="meal-delete">
                    Delete
                  </Button>
                </>
              )}
            </>
          )
        }
      />
      {canEdit ? <MealForm key={meal?.id ?? "new"} meal={meal} onSaved={() => void navigate("/meals")} /> : meal && <MealDetails meal={meal} />}
      <ConfirmDialog
        open={deleting}
        title={`Delete ${meal?.name ?? "this meal"}?`}
        message="Its ingredients stay in your items, and past shopping isn't affected."
        confirmLabel="Delete meal"
        destructive
        loading={remove.loading}
        onCancel={() => setDeleting(false)}
        onConfirm={() => meal && remove.run(meal.id, { onSuccess: () => void navigate("/meals", { replace: true }) })}
      />
    </Page>
  )
}
