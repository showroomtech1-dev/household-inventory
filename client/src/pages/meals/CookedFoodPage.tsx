import { CookingPot } from "lucide-react"
import { useState } from "react"
import { FoodRow } from "../../components/food/FoodRow"
import { ButtonLink } from "../../components/shared/Button"
import { Page, PageHeader, RowList, Toolbar } from "../../components/shared/Layout"
import { FilterChips, Pagination } from "../../components/shared/Navigation"
import { EmptyState, QueryState } from "../../components/shared/States"
import { useCookedFood } from "../../hooks/useFood"
import type { FoodView } from "../../types/food.types"

export default function CookedFoodPage() {
  const [view, setView] = useState<FoodView>("left")
  const food = useCookedFood(view)
  const cook = (
    <ButtonLink to="/meals/cooked/new" icon={<CookingPot className="size-4.5" aria-hidden />} data-cy="cook-new">
      I cooked something
    </ButtonLink>
  )
  return (
    <Page narrow>
      <PageHeader back={{ to: "/meals", label: "Meals" }} title="Cooked food" description="What's in the pot, and what has finished. Everyone at home can update it." actions={cook} />
      <Toolbar>
        <FilterChips
          label="Show"
          value={view}
          onChange={setView}
          options={[
            { value: "left", label: "Still left" },
            { value: "finished", label: "Finished" },
          ]}
          data-cy="food-view"
        />
      </Toolbar>
      <QueryState
        loading={food.loading}
        error={food.error}
        onRetry={food.refresh}
        empty={!food.items.length}
        emptyState={
          view === "left" ? (
            <EmptyState icon={<CookingPot aria-hidden />} title="No cooked food left" message="When you cook, record it here. You'll see how many portions are left, and get an alert when it finishes." />
          ) : (
            <EmptyState icon={<CookingPot aria-hidden />} title="Nothing has finished yet" message="Finished food shows here, with how long it lasted." />
          )
        }
      >
        <RowList aria-label="Cooked food">
          {food.items.map((f) => (
            <FoodRow key={f.id} food={f} />
          ))}
        </RowList>
        <Pagination {...food} />
      </QueryState>
    </Page>
  )
}
