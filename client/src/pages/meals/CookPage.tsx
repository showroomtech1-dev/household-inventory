import { useNavigate, useSearchParams } from "react-router-dom"
import { CookForm } from "../../components/food/CookForm"
import { Page, PageHeader } from "../../components/shared/Layout"
import { ErrorState, Spinner } from "../../components/shared/States"
import { useMeal } from "../../hooks/useMeals"

export default function CookPage() {
  const id = useSearchParams()[0].get("meal") ?? ""
  const navigate = useNavigate()
  const meal = useMeal(id)
  if (meal.loading) return <Spinner />
  return (
    <Page narrow>
      <PageHeader back={{ to: "/meals/cooked", label: "Cooked food" }} title="Record what you cooked" description="Add the pot, then everyone at home can see what's left and you're told when it finishes." />
      {meal.error ? <ErrorState message={meal.error} onRetry={meal.refresh} /> : <CookForm key={id} meal={meal.data} onSaved={() => void navigate("/meals/cooked", { replace: true })} />}
    </Page>
  )
}
