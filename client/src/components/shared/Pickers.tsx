import { useState, type ComponentProps } from "react"
import { useCategories } from "../../hooks/useCatalogue"
import { useMarketOptions } from "../../hooks/useMarkets"
import { UNITS, type Unit } from "../../utils/units"
import { MarketForm } from "../markets/MarketForm"
import { Select } from "./Field"

type SelectProps = Omit<ComponentProps<typeof Select>, "options" | "label"> & { label?: string }

export function UnitSelect({ units = UNITS, label = "Unit", ...rest }: SelectProps & { units?: readonly Unit[] }) {
  return <Select label={label} options={units.map((u) => ({ value: u, label: u }))} {...rest} />
}
export function CategorySelect({ label = "Category", placeholder = "No category", ...rest }: SelectProps) {
  const { data } = useCategories()
  return <Select label={label} placeholder={placeholder} options={(data ?? []).map((c) => ({ value: c.id, label: c.name }))} {...rest} />
}

const NEW = "new"
interface MarketSelectProps {
  value: string
  onChange: (id: string) => void
  label?: string
  placeholder?: string
  error?: string
  hint?: string
  hideLabel?: boolean
  className?: string
  /** Offer "Add a new market" in the list. */
  creatable?: boolean
  "data-cy"?: string
}
export function MarketSelect({ value, onChange, label = "Market", placeholder = "Choose a market", creatable, ...rest }: MarketSelectProps) {
  const { data } = useMarketOptions()
  const [adding, setAdding] = useState(false)
  const options = (data ?? []).map((m) => ({ value: m.id, label: m.location ? `${m.name}, ${m.location}` : m.name }))
  return (
    <>
      <Select
        label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => (e.target.value === NEW ? setAdding(true) : onChange(e.target.value))}
        options={creatable ? [...options, { value: NEW, label: "+ Add a new market" }] : options}
        {...rest}
      />
      {creatable && <MarketForm open={adding} onClose={() => setAdding(false)} onSaved={(id) => onChange(id)} />}
    </>
  )
}
