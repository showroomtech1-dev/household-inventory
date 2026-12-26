import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { useAuth } from "../../contexts/AuthContext"
import type { PurchaseInput, ShoppingListItem } from "../../types/list.types"
import { amountField, asText, optionalMoneyField, toNumber, unitField } from "../../utils/formSchemas"
import { currencySymbol, formatMoney } from "../../utils/money"
import { comparePrice } from "../../utils/prices"
import { formatQuantity } from "../../utils/units"
import { Button } from "../shared/Button"
import { Input } from "../shared/Field"
import { UnitSelect } from "../shared/Pickers"

/** Mirrors the backend purchaseListItemSchema. */
const schema = z.object({ price: optionalMoneyField, quantity: amountField, unit: unitField })
type Values = z.input<typeof schema>

interface Props {
  item: ShoppingListItem
  onSave: (input: PurchaseInput) => void
  /** Puts the cursor in the price as soon as it opens. */
  focusPrice?: boolean
}
/** What was paid and how much was bought, which can differ from what was planned. */
export function PurchaseEditor({ item, onSave, focusPrice }: Props) {
  const { currency } = useAuth()
  const { register, control, handleSubmit, formState, setValue } = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { price: asText(item.totalPrice), quantity: asText(item.purchasedQuantity ?? item.quantity), unit: item.purchasedUnit ?? item.unit },
  })
  const { errors } = formState
  const [price, quantity, unit] = useWatch({ control, name: ["price", "quantity", "unit"] })
  const last = item.lastPurchase
  const message = comparePrice({ price: toNumber(price), quantity: toNumber(quantity), unit }, last, currency)
  const submit = handleSubmit((v) => onSave({ purchased: true, quantity: v.quantity, unit: v.unit, totalPrice: v.price }))
  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="space-y-3">
      <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.2fr)] items-start gap-2">
        <Input label="Total paid" prefix={currencySymbol(currency)} inputMode="decimal" autoComplete="off" enterKeyHint="done" autoFocus={focusPrice} {...register("price")} error={errors.price?.message} data-cy="purchase-price" />
        <Input label="Bought" inputMode="decimal" autoComplete="off" {...register("quantity")} error={errors.quantity?.message} data-cy="purchase-quantity" />
        <UnitSelect {...register("unit")} data-cy="purchase-unit" />
      </div>
      {message ? (
        <p className="text-sm text-fg-muted" aria-live="polite">
          {message}
        </p>
      ) : (
        last?.totalPrice != null && (
          <button
            type="button"
            onClick={() => setValue("price", asText(last.totalPrice))}
            className="min-h-9 rounded-full border border-line-strong px-3.5 py-1.5 text-left text-sm font-medium text-fg hover:bg-subtle"
            data-cy="purchase-same-price"
          >
            Same as last time: {formatMoney(last.totalPrice, currency)} for {formatQuantity(last.quantity, last.unit)}
          </button>
        )
      )}
      <Button type="submit" className="w-full" data-cy="purchase-save">
        Save
      </Button>
    </form>
  )
}
