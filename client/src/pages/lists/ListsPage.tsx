import { Plus, ShoppingBasket } from "lucide-react"
import { useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { ListCard } from "../../components/lists/ListCard"
import { ListForm } from "../../components/lists/ListForm"
import { Button, ButtonLink } from "../../components/shared/Button"
import { Page, PageHeader } from "../../components/shared/Layout"
import { Pagination, Tabs } from "../../components/shared/Navigation"
import { CardSkeletons, EmptyState, QueryState } from "../../components/shared/States"
import { useCan } from "../../hooks/useCan"
import { useLists } from "../../hooks/useLists"
import type { ListStatus } from "../../types/list.types"

export default function ListsPage() {
  const [params, setParams] = useSearchParams()
  const status: ListStatus = params.get("tab") === "completed" ? "completed" : "active"
  const lists = useLists(status)
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const manages = useCan()("list.manage")
  const create = manages && (
    <Button onClick={() => setCreating(true)} icon={<Plus className="size-4.5" aria-hidden />} data-cy="create-list">
      Create list
    </Button>
  )
  return (
    <Page>
      <PageHeader title="Shopping lists" description="What you plan to buy. Ticking something off here doesn't change your household stock." actions={create} />
      <Tabs
        label="Lists"
        value={status}
        onChange={(v) => setParams(v === "active" ? {} : { tab: v }, { replace: true })}
        options={[
          { value: "active", label: "To shop" },
          { value: "completed", label: "Finished" },
        ]}
      />
      <QueryState
        loading={lists.loading}
        error={lists.error}
        onRetry={lists.refresh}
        empty={!lists.items.length}
        skeleton={<CardSkeletons count={3} />}
        emptyState={
          status === "active" ? (
            <EmptyState
              icon={<ShoppingBasket aria-hidden />}
              title="Nothing to shop for"
              message={manages ? "Create a list and type items in, or choose meals and let their ingredients fill it." : "An owner or manager can start one. Adding something from household stock starts one too."}
              action={
                manages && (
                  <>
                    {create}
                    <ButtonLink to="/meals" variant="secondary">
                      Plan from meals
                    </ButtonLink>
                  </>
                )
              }
            />
          ) : (
            <EmptyState icon={<ShoppingBasket aria-hidden />} title="No finished lists" message="A list moves here once you finish shopping with it." />
          )
        }
      >
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lists.items.map((l) => (
            <ListCard key={l.id} list={l} />
          ))}
        </ul>
        <Pagination {...lists} />
      </QueryState>
      <ListForm open={creating} onClose={() => setCreating(false)} onSaved={(id) => void navigate(`/lists/${id}`)} />
    </Page>
  )
}
