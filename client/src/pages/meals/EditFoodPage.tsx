import { useNavigate, useParams } from "react-router-dom"
import { EditFoodForm } from "../../components/food/EditFoodForm"
import { Page, PageHeader } from "../../components/shared/Layout"
import { ErrorState, Spinner } from "../../components/shared/States"
import { useFood } from "../../hooks/useFood"

export default function EditFoodPage() {
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const { data: food, loading, error, refresh } = useFood(id)
  if (loading) return <Spinner />
  return (
    <Page narrow>
      <PageHeader back={{ to: "/meals/cooked", label: "Cooked food" }} title={food ? `Edit ${food.name}` : "Edit cooked food"} />
      {food ? <EditFoodForm key={food.id} food={food} onSaved={() => void navigate("/meals/cooked", { replace: true })} /> : <ErrorState message={error ?? "This food was removed."} onRetry={refresh} />}
    </Page>
  )
}
