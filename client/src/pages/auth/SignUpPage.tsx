import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link, useLocation } from "react-router-dom"
import { z } from "zod"
import { AuthLayout } from "../../components/auth/AuthLayout"
import { GoogleButton } from "../../components/auth/GoogleButton"
import { VerifyEmail } from "../../components/auth/VerifyEmail"
import { FormError } from "../../components/shared/Alert"
import { Button } from "../../components/shared/Button"
import { Input, PasswordInput } from "../../components/shared/Field"
import { useSignIn } from "../../hooks/useAccount"
import { nameField } from "../../utils/formSchemas"

/** Mirrors the backend registerSchema. */
const schema = z.object({ fullName: nameField(2, 120), email: z.string().trim().email("Enter a valid email address"), password: z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters") })
type Values = z.infer<typeof schema>

export default function SignUpPage() {
  const { register: create } = useSignIn()
  const { state } = useLocation()
  const from = state as { verify?: string; email?: string } | null
  const [verifying, setVerifying] = useState<string | null>(from?.verify ?? null)
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { fullName: "", email: from?.email ?? "", password: "" } })
  const { errors } = formState

  if (verifying)
    return (
      <AuthLayout title="Check your email" subtitle={`We sent a code to ${verifying}.`}>
        <VerifyEmail email={verifying} onBack={() => setVerifying(null)} />
      </AuthLayout>
    )
  const submit = handleSubmit((v) => create.run(v, { onSuccess: (r) => setVerifying(r.email) }))
  return (
    <AuthLayout
      title={from?.email ? "Create your account" : "Create your household"}
      subtitle="Track what's at home, plan the shopping, and see how prices move."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/sign-in" state={state} className="font-semibold text-link hover:underline">
            Sign in
          </Link>
          <span className="mt-3 block">
            See{" "}
            <Link to="/privacy" className="font-semibold text-link hover:underline" data-cy="sign-up-privacy">
              what HomeStock keeps about you
            </Link>
            .
          </span>
        </>
      }
    >
      <GoogleButton />
      <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
        <Input label="Your name" autoComplete="name" {...register("fullName")} error={errors.fullName?.message} data-cy="full-name" />
        <Input label="Email" type="email" autoComplete="email" {...register("email")} error={errors.email?.message} data-cy="email" />
        <PasswordInput label="Password" autoComplete="new-password" hint="At least 8 characters." {...register("password")} error={errors.password?.message} data-cy="password" />
        <FormError message={create.error} />
        <Button type="submit" className="w-full" loading={create.loading} data-cy="sign-up-submit">
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}
