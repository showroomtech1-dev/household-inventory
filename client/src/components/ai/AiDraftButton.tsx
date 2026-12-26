import { Sparkles } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { useAiStatus } from "../../hooks/useAi"
import type { AiFeature } from "../../types/ai.types"
import { formatTokens } from "../../utils/ai"
import { failureReason } from "../../utils/errors"
import { Alert } from "../shared/Alert"
import { Button } from "../shared/Button"

export const AI_SETTINGS = "/settings?tab=ai"
const linkClass = "font-semibold text-link underline-offset-4 hover:underline"

interface Props {
  feature: AiFeature
  loading: boolean
  disabled?: boolean
  onClick: () => void
  /** Shown instead of the button when no key is set up. */
  invitation: string
  /** What is sent, and to whom. */
  disclosure: (provider: string) => string
  children: ReactNode
  "data-cy": string
}
/** The one button that spends AI tokens. */
export function AiDraftButton({ feature, loading, disabled, onClick, invitation, disclosure, children, ...rest }: Props) {
  const { data: status, error, refresh } = useAiStatus(feature)
  if (error && !status)
    return (
      <p className="text-sm text-fg-muted">
        Couldn't check whether AI is ready.{" "}
        <button type="button" onClick={refresh} className={linkClass} data-cy="ai-status-retry">
          Try again
        </button>
      </p>
    )
  if (!status) return null
  if (!status.available)
    return (
      <p className="text-sm text-fg-muted" data-cy="ai-invitation">
        {invitation}{" "}
        <Link to={AI_SETTINGS} className={linkClass} data-cy="ai-set-up">
          Set up AI
        </Link>
      </p>
    )
  const balance = status.credits?.balance
  const empty = balance !== undefined && balance <= 0
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button loading={loading} disabled={disabled || empty} onClick={onClick} icon={<Sparkles className="size-4" aria-hidden />} data-cy={rest["data-cy"]}>
          {children}
        </Button>
        {balance !== undefined && !empty && <span className="text-xs text-fg-muted">{formatTokens(balance)} AI tokens left</span>}
      </div>
      {empty && (
        <p className="text-sm text-fg-muted" data-cy="ai-no-tokens">
          You have no AI tokens left. Ask whoever runs HomeStock for more, or{" "}
          <Link to={AI_SETTINGS} className={linkClass}>
            add your own API key
          </Link>
          .
        </p>
      )}
      <p className="text-xs text-fg-muted">{loading ? "This can take up to a minute." : disclosure(status.providerLabel ?? "the AI provider")}</p>
    </div>
  )
}

const FIX_IN_SETTINGS = new Set(["no_key", "no_credits", "key_rejected", "provider_account", "model_rejected"])
/** Why a draft failed, with a way to Settings when that is where it gets fixed. */
export function AiError({ message, error }: { message: string | null; error: unknown }) {
  if (!message) return null
  const fixable = FIX_IN_SETTINGS.has(failureReason(error) ?? "")
  return (
    <div role="alert" data-cy="ai-error">
      <Alert
        tone="danger"
        action={
          fixable && (
            <Link to={AI_SETTINGS} className="font-semibold underline underline-offset-4">
              AI settings
            </Link>
          )
        }
      >
        {message}
      </Alert>
    </div>
  )
}

/** The model that answered may be a backup, so it is named. */
export function MadeWith({ model, tokens }: { model: string; tokens: number }) {
  return (
    <p className="text-xs break-words text-fg-muted" data-cy="ai-made-with">
      Made with {model}
      {tokens > 0 && `, ${formatTokens(tokens)} tokens`}. AI can be wrong, so check it before you save.
    </p>
  )
}
