import type { ComponentProps } from "react"
import { Input } from "../shared/Field"

export const codePattern = /^\d{6}$/
export function CodeField(props: Omit<ComponentProps<typeof Input>, "label">) {
  return <Input label="6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" data-cy="code" {...props} />
}
