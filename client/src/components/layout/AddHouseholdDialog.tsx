import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useAuth } from "../../contexts/AuthContext"
import { useHouseholdMoves } from "../../hooks/useMembers"
import { nameField } from "../../utils/formSchemas"
import { CURRENCIES } from "../../utils/money"
import { Button } from "../shared/Button"
import { Input, Select } from "../shared/Field"
import { Modal } from "../shared/Modal"

/** Mirrors the backend createHouseholdSchema. */
const schema = z.object({ name: nameField(2, 120), currency: z.string().length(3) })

/** For someone who looks after another home as well, such as a parent's in another town. */
export function AddHouseholdDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Add a household" description="It starts empty, with its own stock, trips and spending. You can invite the people who live there, or manage it yourself." data-cy="add-household-dialog">
      <Fields onClose={onClose} />
    </Modal>
  )
}
function Fields({ onClose }: { onClose: () => void }) {
  const { currency } = useAuth()
  const { create } = useHouseholdMoves()
  const { register, handleSubmit, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { name: "", currency } })
  const { errors } = formState
  return (
    <form onSubmit={(e) => void handleSubmit((v) => create.run(v, { onSuccess: onClose }))(e)} className="space-y-4" noValidate>
      <Input label="Household name" placeholder="e.g. Mum's house, Ibadan" autoComplete="off" {...register("name")} error={errors.name?.message} data-cy="add-household-name" />
      <Select label="Currency" options={[...new Set([currency, ...CURRENCIES])].map((c) => ({ value: c, label: c }))} {...register("currency")} data-cy="add-household-currency" />
      <Button type="submit" className="w-full" loading={create.loading} data-cy="add-household-save">
        Add and open it
      </Button>
    </form>
  )
}
