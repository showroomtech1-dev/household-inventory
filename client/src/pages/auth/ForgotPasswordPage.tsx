import { zodResolver } from "@hookform/resolvers/zod"
import { useState, type FormEvent } from "react"
import { useForm } from "react-hook-form"
import { Link } from "react-router-dom"
import { z } from "zod"
import { AuthLayout } from "../../components/auth/AuthLayout"
import { CodeField, codePattern } from "../../components/auth/CodeField"
import { FormError } from "../../components/shared/Alert"
import { Button } from "../../components/shared/Button"
import { Input, PasswordInput } from "../../components/shared/Field"
import { useSignIn } from "../../hooks/useAccount"

const emailSchema = z.object({ email: z.string().trim().email("Enter a valid email address") })
/** Mirrors the backend resetPasswordSchema. */
const resetSchema = z.object({ code: z.string().regex(codePattern, "Enter the 6-digit code"), password: z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters") })

const back = (
  <Link to="/sign-in" className="font-semibold text-link hover:underline">
    Back to sign in
  </Link>
)

function ResetForm({ email }: { email: string }) {
  const { reset, forgot } = useSignIn()
  const { register, handleSubmit, formState } = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema), defaultValues: { code: "", password: "" } })
  const { errors } = formState
  const submit = handleSubmit((v) => reset.run({ email, ...v }))
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
      <CodeField {...register("code")} error={errors.code?.message} />
      <PasswordInput label="New password" autoComplete="new-password" hint="At least 8 characters." {...register("password")} error={errors.password?.message} data-cy="password" />
      <FormError message={reset.error ?? forgot.error} />
      <Button type="submit" className="w-full" loading={reset.loading} data-cy="reset-submit">
        Change password and sign in
      </Button>
      <Button variant="link" loading={forgot.loading} onClick={() => forgot.run(email)} data-cy="reset-resend">
        Send a new code
      </Button>
    </form>
  )
}

export default function ForgotPasswordPage() {
  const { forgot } = useSignIn()
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string>()
  const [sent, setSent] = useState(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const parsed = emailSchema.safeParse({ email })
    setError(parsed.success ? undefined : parsed.error.issues[0].message)
    if (parsed.success) forgot.run(parsed.data.email, { onSuccess: () => setSent(true) })
  }
  if (sent)
    return (
      <AuthLayout title="Choose a new password" subtitle={`If ${email.trim()} has an account, a code is on its way.`} footer={back}>
        <ResetForm email={email.trim()} />
      </AuthLayout>
    )
  return (
    <AuthLayout title="Reset your password" subtitle="We'll email you a code to choose a new one." footer={back}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} data-cy="email" />
        <FormError message={forgot.error} />
        <Button type="submit" className="w-full" loading={forgot.loading} data-cy="forgot-submit">
          Send code
        </Button>
      </form>
    </AuthLayout>
  )
}
