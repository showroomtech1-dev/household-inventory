import { CookingPot, ListOrdered, Pencil } from "lucide-react"
import { useState } from "react"
import { useParams } from "react-router-dom"
import { MealDetails } from "../../components/meals/MealDetails"
import { StepRow } from "../../components/meals/StepRow"
import { ButtonLink } from "../../components/shared/Button"
import { Page, PageHeader, Section, StickyActions } from "../../components/shared/Layout"
import { EmptyState, ErrorState, Spinner } from "../../components/shared/States"
import { useCan } from "../../hooks/useCan"
import { useMeal } from "../../hooks/useMeals"
import { useWakeLock } from "../../hooks/useWakeLock"
import { cookingTicks } from "../../lib/cookingTicks"
import type { Meal } from "../../types/meal.types"
import { duration, plural } from "../../utils/labels"

/** A meal to cook from: what goes in, then each step to tick off. */
export default function HowToMakePage() {
  const { id = "" } = useParams()
  const { data: meal, loading, error, refresh } = useMeal(id)
  if (loading) return <Spinner />
  return <Page narrow>{meal ? <HowTo key={meal.id} meal={meal} /> : <ErrorState message={error ?? "This meal was deleted."} onRetry={refresh} />}</Page>
}

function HowTo({ meal }: { meal: Meal }) {
  const canEdit = useCan()("meal.manage")
  useWakeLock()
  const [ticked, setTicked] = useState(() => cookingTicks.read(meal.id))
  const { steps } = meal
  const minutes = steps.reduce((sum, s) => sum + (s.minutes ?? 0), 0)
  const done = steps.filter((s) => ticked.includes(s.id)).length
  const tick = (stepId: string, on: boolean) => {
    const next = on ? [...ticked, stepId] : ticked.filter((t) => t !== stepId)
    setTicked(next)
    cookingTicks.write(meal.id, next)
  }
  const edit = `/meals/${meal.id}#steps`
  return (
    <>
      <PageHeader
        back={{ to: `/meals/${meal.id}`, label: meal.name }}
        title={`How to make ${meal.name}`}
        description={minutes > 0 ? `${plural(steps.length, "step")}, about ${duration(minutes)}` : undefined}
        actions={
          canEdit &&
          steps.length > 0 && (
            <ButtonLink to={edit} variant="secondary" icon={<Pencil className="size-4.5" aria-hidden />} data-cy="steps-edit">
              Edit steps
            </ButtonLink>
          )
        }
      />
      <MealDetails meal={meal} />
      <Section title="Steps" description={done > 0 ? `${done} of ${steps.length} done` : undefined} className="mt-8">
        {steps.length > 0 ? (
          <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            {steps.map((s, i) => (
              <StepRow key={s.id} mealId={meal.id} step={s} number={i + 1} done={ticked.includes(s.id)} onDone={(on) => tick(s.id, on)} />
            ))}
          </ol>
        ) : (
          <EmptyState
            compact
            icon={<ListOrdered aria-hidden />}
            title="No steps yet"
            message={canEdit ? "Write down how you make it, and anyone at home can follow along." : "An owner or manager can write down how it's made."}
            action={
              canEdit && (
                <ButtonLink to={edit} size="sm" data-cy="steps-write">
                  Write the steps
                </ButtonLink>
              )
            }
          />
        )}
      </Section>
      <StickyActions>
        <ButtonLink to={`/meals/cooked/new?meal=${meal.id}`} onClick={() => cookingTicks.write(meal.id, [])} icon={<CookingPot className="size-4.5" aria-hidden />} data-cy="steps-cooked">
          I cooked this
        </ButtonLink>
      </StickyActions>
    </>
  )
}
