import { useState, type FormEvent } from "react"
import { useSignIn } from "../../hooks/useAccount"
import { FormError } from "../shared/Alert"
import { Button } from "../shared/Button"
import { CodeField, codePattern } from "./CodeField"

/** The last step of signing up: the code we emailed. */
export function VerifyEmail({ email, onBack }: { email: string; onBack: () => void }) {
  const { verify, resend } = useSignIn()
  const [code, setCode] = useState("")
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (codePattern.test(code)) verify.run({ email, code })
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <CodeField value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} hint="It can take a minute. Check spam too." />
      <FormError message={verify.error ?? resend.error} />
      <Button type="submit" className="w-full" loading={verify.loading} disabled={!codePattern.test(code)} data-cy="verify-submit">
        Confirm email
      </Button>
      <div className="flex justify-between">
        <Button variant="link" onClick={onBack} data-cy="verify-back">
          Use another email
        </Button>
        <Button variant="link" loading={resend.loading} onClick={() => resend.run(email)} data-cy="verify-resend">
          Send a new code
        </Button>
      </div>
    </form>
  )
}
