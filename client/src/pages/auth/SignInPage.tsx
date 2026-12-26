import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { z } from "zod"
import { AuthLayout } from "../../components/auth/AuthLayout"
import { GoogleButton } from "../../components/auth/GoogleButton"
import { FormError } from "../../components/shared/Alert"
import { Button } from "../../components/shared/Button"
import { Input, PasswordInput } from "../../components/shared/Field"
import { useSignIn } from "../../hooks/useAccount"
import { fieldErrors } from "../../utils/errors"

/** Mirrors the backend loginSchema. */
const schema = z.object({ email: z.string().trim().email("Enter a valid email address"), password: z.string().min(1, "Enter your password") })
type Values = z.infer<typeof schema>

export default function SignInPage() {
  const { login, resend } = useSignIn()
  const navigate = useNavigate()
  const { state } = useLocation()
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: (state as { email?: string } | null)?.email ?? "", password: "" } })
  const { errors } = formState
  const submit = handleSubmit((v) =>
    login.run(v, {
      onError: (err) => {
        // Right password, unconfirmed email: send a fresh code and pick up where they left off.
        if (!fieldErrors(err).some((e) => e.message === "unverified")) return
        resend.run(v.email)
        void navigate("/sign-up", { state: { ...(state as object | null), verify: v.email } })
      },
    }),
  )
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your household."
      footer={
        <>
          New here?{" "}
          <Link to="/sign-up" state={state} className="font-semibold text-link hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <GoogleButton />
      <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
        <Input label="Email" type="email" autoComplete="email" {...register("email")} error={errors.email?.message} data-cy="email" />
        <PasswordInput label="Password" autoComplete="current-password" {...register("password")} error={errors.password?.message} data-cy="password" />
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm font-medium text-link hover:underline">
            Forgot your password?
          </Link>
        </div>
        <FormError message={login.error} />
        <Button type="submit" className="w-full" loading={login.loading} data-cy="sign-in-submit">
          Sign in
        </Button>
      </form>
    </AuthLayout>
  )
}
