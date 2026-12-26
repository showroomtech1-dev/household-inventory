import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useMarketActions } from "../../hooks/useMarkets"
import type { Market, MarketKind } from "../../types/market.types"
import { nameField, noteField } from "../../utils/formSchemas"
import { MARKET_LABELS, options } from "../../utils/labels"
import { Button } from "../shared/Button"
import { Input, Select, Textarea } from "../shared/Field"
import { Modal } from "../shared/Modal"

/** Mirrors the backend createMarketSchema. */
const schema = z.object({ name: nameField(2, 120), kind: z.enum(Object.keys(MARKET_LABELS) as [MarketKind, ...MarketKind[]]), location: noteField(200), description: noteField(500) })
type Values = z.input<typeof schema>

interface Props {
  open: boolean
  market?: Market | null
  onClose: () => void
  onSaved?: (id: string) => void
}
export function MarketForm({ open, market, onClose, ...rest }: Props) {
  return (
    <Modal open={open} onClose={onClose} title={market ? "Edit market" : "Add a market"} description="Anywhere you shop: an open market, a shop, a supermarket or a website." data-cy="market-dialog">
      <Fields key={market?.id ?? "new"} market={market} onClose={onClose} {...rest} />
    </Modal>
  )
}

function Fields({ market, onClose, onSaved }: Omit<Props, "open">) {
  const { create, update } = useMarketActions()
  const { register, handleSubmit, formState } = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: market?.name ?? "", kind: market?.kind ?? "open_market", location: market?.location ?? "", description: market?.description ?? "" },
  })
  const { errors } = formState
  const save = handleSubmit((v) => {
    if (market) update.run({ id: market.id, ...v }, { onSuccess: onClose })
    else
      create.run(v, {
        onSuccess: (r) => {
          onSaved?.(r.id)
          onClose()
        },
      })
  })
  return (
    <form
      // The dialog may sit inside another form; its submit must not reach that one.
      onSubmit={(e) => {
        e.stopPropagation()
        void save(e)
      }}
      className="space-y-4"
      noValidate
    >
      <Input label="Name" placeholder="e.g. Bodija Market" {...register("name")} error={errors.name?.message} data-cy="market-name" />
      <Select label="Type" options={options(MARKET_LABELS)} {...register("kind")} data-cy="market-kind" />
      <Input label="Location (optional)" placeholder="e.g. Bodija, Ibadan" {...register("location")} error={errors.location?.message} data-cy="market-location" />
      <Textarea label="Description (optional)" placeholder="What it's good for, which day to go, who to ask for" {...register("description")} error={errors.description?.message} data-cy="market-description" />
      <Button type="submit" className="w-full" loading={create.loading || update.loading} data-cy="market-save">
        {market ? "Save changes" : "Add market"}
      </Button>
    </form>
  )
}
