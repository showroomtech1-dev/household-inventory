import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useAuth } from "../../contexts/AuthContext"
import { useAccount } from "../../hooks/useAccount"
import { timeZoneOptions } from "../../utils/formatDate"
import { nameField } from "../../utils/formSchemas"
import { CURRENCIES } from "../../utils/money"
import { FormError } from "../shared/Alert"
import { Button } from "../shared/Button"
import { Card } from "../shared/Display"
import { Input, PasswordInput, Select } from "../shared/Field"
import { Section } from "../shared/Layout"

/** Mirrors the backend updateMeSchema. */
const profileSchema = z.object({ fullName: nameField(2, 120), timeZone: z.string().min(1), staleListDays: z.coerce.number({ message: "Enter a number of days" }).int("Use whole days").min(1, "At least 1 day").max(90, "At most 90 days") })
function Profile() {
  const { me } = useAuth()
  const { updateMe } = useAccount()
  const { register, handleSubmit, formState } = useForm<z.input<typeof profileSchema>, unknown, z.output<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    values: { fullName: me!.fullName, timeZone: me!.timeZone, staleListDays: me!.staleListDays },
  })
  const { errors, isDirty } = formState
  return (
    <form onSubmit={(e) => void handleSubmit((v) => updateMe.run(v))(e)} className="space-y-4" noValidate>
      <Input label="Your name" autoComplete="name" {...register("fullName")} error={errors.fullName?.message} data-cy="profile-name" />
      <Input label="Email" value={me!.email} readOnly disabled />
      <Select label="Time zone" options={timeZoneOptions(me!.timeZone)} {...register("timeZone")} data-cy="profile-time-zone" />
      <Input label="Tell me when list items have waited (days)" inputMode="numeric" {...register("staleListDays")} error={errors.staleListDays?.message} data-cy="profile-stale-days" />
      <Button type="submit" disabled={!isDirty} loading={updateMe.loading} data-cy="profile-save">
        Save profile
      </Button>
    </form>
  )
}

const householdSchema = z.object({ name: nameField(2, 120), currency: z.string().length(3) })
function Household() {
  const { me } = useAuth()
  const { updateHousehold } = useAccount()
  const current = me!.household
  const { register, handleSubmit, formState } = useForm<z.infer<typeof householdSchema>>({ resolver: zodResolver(householdSchema), values: { name: current.name, currency: current.currency } })
  const { errors, isDirty } = formState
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

/** Mirrors the backend changePasswordSchema. */
const passwordSchema = z.object({ currentPassword: z.string().max(200), password: z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters") })
function Password() {
  const { me } = useAuth()
  const { setPassword } = useAccount()
  const { register, handleSubmit, formState, reset } = useForm<z.infer<typeof passwordSchema>>({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: "", password: "" } })
  const { errors } = formState
  const submit = handleSubmit((v) => setPassword.run({ password: v.password, currentPassword: me!.hasPassword ? v.currentPassword : undefined }, { onSuccess: () => reset() }))
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
      {me!.hasPassword ? (
        <PasswordInput label="Current password" autoComplete="current-password" {...register("currentPassword")} error={errors.currentPassword?.message} data-cy="current-password" />
      ) : (
        <p className="text-sm text-fg-muted">You sign in with Google. Set a password if you'd like to sign in with your email too.</p>
      )}
      <PasswordInput label="New password" autoComplete="new-password" hint="At least 8 characters." {...register("password")} error={errors.password?.message} data-cy="new-password" />
      <FormError message={setPassword.error} />
      <Button type="submit" loading={setPassword.loading} data-cy="password-save">
        {me!.hasPassword ? "Change password" : "Set password"}
      </Button>
    </form>
  )
}

export function ProfileSettings() {
  return (
    <div className="space-y-8">
      <Section title="You">
        <Card>
          <Profile />
        </Card>
      </Section>
      <Section title="Household">
        <Card>
          <Household />
        </Card>
      </Section>
      <Section title="Password">
        <Card>
          <Password />
        </Card>
      </Section>
    </div>
  )
}
