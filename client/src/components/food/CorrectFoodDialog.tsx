import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useAuth } from "../../contexts/AuthContext"
import { useFoodActions } from "../../hooks/useFood"
import type { CookedFood } from "../../types/food.types"
import { todayIn } from "../../utils/formatDate"
import { asText, countField, dayField, noteField } from "../../utils/formSchemas"
import { Button } from "../shared/Button"
import { Input } from "../shared/Field"
import { Modal } from "../shared/Modal"

/** Mirrors the backend correctFoodSchema. */
const schema = z
  .object({ portions: countField(1, 200), portionsLeft: countField(0, 200), cookedOn: dayField, note: noteField(300) })
  .refine((v) => v.portionsLeft <= v.portions, { message: "This can't be more than you cooked", path: ["portionsLeft"] })

export function CorrectFoodDialog({ food, onClose }: { food: CookedFood | null; onClose: () => void }) {
  return (
    <Modal open={food !== null} onClose={onClose} title={food?.name ?? ""} description="Set it to what's really in the pot." size="sm" data-cy="correct-food-dialog">
      {food && <Fields food={food} onClose={onClose} />}
    </Modal>
  )
}

function Fields({ food, onClose }: { food: CookedFood; onClose: () => void }) {
  const { timeZone } = useAuth()
  const { correct } = useFoodActions()
  const { register, handleSubmit, formState } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { portions: asText(food.portions), portionsLeft: food.status === "finished" ? "" : asText(food.portionsLeft), cookedOn: food.cookedOn, note: food.note ?? "" },
  })
  const { errors } = formState
  return (
    <form onSubmit={(e) => void handleSubmit((input) => correct.run({ id: food.id, input }, { onSuccess: onClose }))(e)} className="space-y-4" noValidate>
      <div className="grid grid-cols-2 items-start gap-3">
        <Input label="Portions left" inputMode="numeric" autoComplete="off" {...register("portionsLeft")} error={errors.portionsLeft?.message} data-cy="food-left" />
        <Input label="Portions cooked" inputMode="numeric" autoComplete="off" {...register("portions")} error={errors.portions?.message} data-cy="food-portions" />
      </div>
      <Input label="Cooked on" type="date" max={todayIn(timeZone)} {...register("cookedOn")} error={errors.cookedOn?.message} data-cy="food-date" />
      <Input label="Note (optional)" autoComplete="off" {...register("note")} error={errors.note?.message} data-cy="food-note" />
      <Button type="submit" className="w-full" loading={correct.loading} data-cy="food-save">
        Save
      </Button>
    </form>
  )
}
