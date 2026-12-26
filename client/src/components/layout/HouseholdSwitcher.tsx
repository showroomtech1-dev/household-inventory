import { Check, ChevronsUpDown, House, Plus } from "lucide-react"
import { useState } from "react"
import { useAuth } from "../../contexts/AuthContext"
import { useHouseholdMoves, useMyHouseholds } from "../../hooks/useMembers"
import { cn } from "../../utils/cn"
import { Menu } from "../shared/Menu"
import { AddHouseholdDialog } from "./AddHouseholdDialog"

/** Only shown to someone with more than one home, so what they record never goes to the wrong one unnoticed. */
export const useHasSeveralHomes = () => (useMyHouseholds().data?.households.length ?? 0) > 1

/** Names the household that is open, and opens another. */
export function HouseholdSwitcher({ className }: { className?: string }) {
  const { me } = useAuth()
  const { data } = useMyHouseholds()
  const { open } = useHouseholdMoves()
  const [adding, setAdding] = useState(false)
  const name = me!.household.name
  return (
    <>
      <Menu
        label="Change household"
        trigger={
          <button
            type="button"
            aria-label={`Household: ${name}. Change household`}
            disabled={open.loading}
            className={cn("flex h-11 min-w-0 items-center gap-2 rounded-xl px-3 text-left text-sm font-semibold disabled:opacity-60", className)}
            data-cy="household-switcher"
          >
            <span className="min-w-0 flex-1 truncate">{name}</span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-70" aria-hidden />
          </button>
        }
        items={[
          ...(data?.households ?? []).map((h) => {
            const here = h.id === me!.household.id
            return { label: h.name, icon: here ? <Check aria-label="Open now" /> : <House aria-hidden />, onSelect: () => !here && open.run(h.id), "data-cy": "switch-household" }
          }),
          { label: "Add a household", icon: <Plus aria-hidden />, onSelect: () => setAdding(true), "data-cy": "switcher-add-household" },
        ]}
      />
      <AddHouseholdDialog open={adding} onClose={() => setAdding(false)} />
    </>
  )
}
