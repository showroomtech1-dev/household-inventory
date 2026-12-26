import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useAuth } from "../../../contexts/AuthContext"
import { useAccount } from "../../../hooks/useAccount"
import { useCan } from "../../../hooks/useCan"
import { nameField } from "../../../utils/formSchemas"
import { CURRENCIES } from "../../../utils/money"
import { Button } from "../../shared/Button"
import { Details } from "../../shared/Display"
import { Input, Select } from "../../shared/Field"

/** Mirrors the backend updateHouseholdSchema. */
const schema = z.object({ name: nameField(2, 120), currency: z.string().length(3) })

export function HouseholdDetails() {
  const { me } = useAuth()
  const can = useCan()
  const { updateHousehold } = useAccount()
  const current = me!.household
  const { register, handleSubmit, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), values: { name: current.name, currency: current.currency } })
  const { errors, isDirty } = formState
  if (!can("household.manage"))
    return (
      <Details
        items={[
          { label: "Household name", value: current.name },
          { label: "Currency", value: current.currency },
        ]}
      />
    )
  return (
    <form onSubmit={(e) => void handleSubmit((v) => updateHousehold.run(v))(e)} className="space-y-4" noValidate>
      <Input label="Household name" {...register("name")} error={errors.name?.message} data-cy="household-name" />
      <Select
        label="Currency"
        hint="Prices already recorded keep their numbers. Nothing is converted."
        options={[...new Set([current.currency, ...CURRENCIES])].map((c) => ({ value: c, label: c }))}
        {...register("currency")}
        data-cy="household-currency"
      />
      <Button type="submit" disabled={!isDirty} loading={updateHousehold.loading} data-cy="household-save">
        Save household
      </Button>
    </form>
  )
}
