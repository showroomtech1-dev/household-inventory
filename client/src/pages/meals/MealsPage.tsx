import { BookOpen, CookingPot, Heart, Plus, UtensilsCrossed } from "lucide-react"
import { useCallback, useState } from "react"
import { useNavigate } from "react-router-dom"
import { MealCard } from "../../components/meals/MealCard"
import { TemplatesDialog } from "../../components/meals/TemplatesDialog"
import { Button, ButtonLink } from "../../components/shared/Button"
import { SearchInput } from "../../components/shared/Field"
import { Page, PageHeader, Toolbar } from "../../components/shared/Layout"
import { FilterChips, Pagination } from "../../components/shared/Navigation"
import { CardSkeletons, EmptyState, QueryState } from "../../components/shared/States"
import { useCan } from "../../hooks/useCan"
import { useDebounce } from "../../hooks/useDebounce"
import { useMealActions, useMeals } from "../../hooks/useMeals"
import type { MealListItem } from "../../types/meal.types"
import { plural } from "../../utils/labels"

export default function MealsPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [show, setShow] = useState<"all" | "favourites">("all")
  const [picked, setPicked] = useState<string[]>([])
  const [templates, setTemplates] = useState(false)
  const debounced = useDebounce(search)
  const meals = useMeals({ search: debounced || undefined, favourites: show === "favourites" || undefined })
  const { favourite } = useMealActions()
  const { run: runFavourite } = favourite
  const onPick = useCallback((id: string, on: boolean) => setPicked((p) => (on ? [...p, id] : p.filter((x) => x !== id))), [])
  const onFavourite = useCallback((m: MealListItem) => runFavourite({ id: m.id, isFavourite: !m.isFavourite }), [runFavourite])
  const can = useCan()
  const canEdit = can("meal.manage")
  const canPlan = can("list.manage")
  const starters = (
    <Button variant="secondary" onClick={() => setTemplates(true)} icon={<BookOpen className="size-4.5" aria-hidden />} data-cy="open-templates">
      Starter meals
    </Button>
  )
  const add = (
    <ButtonLink to="/meals/new" icon={<Plus className="size-4.5" aria-hidden />} data-cy="new-meal">
      New meal
    </ButtonLink>
  )
  const empty = debounced ? (
    <EmptyState icon={<UtensilsCrossed aria-hidden />} title="No meal matches" message={`Nothing in your meals is called “${debounced}”.`} />
  ) : show === "favourites" ? (
    <EmptyState icon={<Heart aria-hidden />} title="No favourites yet" message="Tap the heart on a meal you cook often to keep it here." />
  ) : (
    <EmptyState
      icon={<UtensilsCrossed aria-hidden />}
      title="No meals saved yet"
      message={canEdit ? "Save what goes into a meal once, then turn it into a shopping list whenever you cook it." : "Meals an owner or manager saves show here."}
      action={
        canEdit && (
          <>
            {add}
            {starters}
          </>
        )
      }
    />
  )
  return (
    <Page>
      <PageHeader
        title="Meals"
        description={canPlan ? "Tick the meals you're planning, and what you need to buy is worked out from what's at home." : "What goes into each meal."}
        actions={
          <>
            <ButtonLink to="/meals/cooked" variant="secondary" icon={<CookingPot className="size-4.5" aria-hidden />} data-cy="open-cooked">
              Cooked food
            </ButtonLink>
            {canEdit && starters}
            {canEdit && add}
          </>
        }
      />
      <Toolbar>
        <SearchInput label="Search meals" value={search} onChange={setSearch} className="sm:max-w-sm sm:flex-1" data-cy="meal-search" />
        <FilterChips
          label="Show"
          value={show}
          onChange={setShow}
          options={[
            { value: "all", label: "All meals" },
            { value: "favourites", label: "Favourites" },
          ]}
        />
      </Toolbar>
      <QueryState loading={meals.loading} error={meals.error} onRetry={meals.refresh} empty={!meals.items.length} skeleton={<CardSkeletons />} emptyState={empty}>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {meals.items.map((m) => (
            <MealCard key={m.id} meal={m} picked={picked.includes(m.id)} canPlan={canPlan} canEdit={canEdit} onPick={onPick} onFavourite={onFavourite} />
          ))}
        </ul>
        <Pagination {...meals} />
      </QueryState>
      {picked.length > 0 && (
        <div className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 mt-6 flex animate-pop-in items-center gap-3 rounded-2xl bg-deep p-3 pl-5 text-on-deep shadow-pop lg:bottom-5" role="status">
          <p className="min-w-0 flex-1 text-sm font-semibold">{plural(picked.length, "meal")} chosen</p>
          <Button className="bg-transparent text-on-deep hover:bg-deep-raised" onClick={() => setPicked([])} data-cy="clear-picked">
            Clear
          </Button>
          <Button variant="accent" onClick={() => void navigate(`/meals/plan?meals=${picked.join(",")}`)} data-cy="plan-meals">
            See what to buy
          </Button>
        </div>
      )}
      <TemplatesDialog open={templates} onClose={() => setTemplates(false)} />
    </Page>
  )
}
