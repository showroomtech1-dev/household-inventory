import { Coins } from "lucide-react"
import { Link } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import { useAiStatus } from "../../hooks/useAi"
import { useCreditSummary } from "../../hooks/useAiCredits"
import { formatTokens } from "../../utils/ai"
import { cn } from "../../utils/cn"
import { AI_SETTINGS } from "./AiDraftButton"

/** Your own AI tokens left. Only there while they are being counted. */
export function AiTokenIndicator({ onDeep, className }: { onDeep?: boolean; className?: string }) {
  const { me } = useAuth()
  const { data: status } = useAiStatus()
  const counted = Boolean(status?.credits)
  const { data: summary } = useCreditSummary(counted && Boolean(me?.isAdmin))
  if (!status?.credits) return null
  const { balance } = status.credits
  const empty = balance <= 0
  const label = empty ? "No AI tokens left" : `${balance.toLocaleString("en")} AI tokens left`
  return (
    <Link
      to={AI_SETTINGS}
      aria-label={label}
      title={summary ? `${label}. Everyone together: ${summary.totalBalance.toLocaleString("en")}` : label}
      className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold", empty ? "bg-danger-soft text-danger" : onDeep ? "bg-deep-raised text-on-deep" : "bg-subtle text-fg-muted", className)}
      data-cy="ai-token-indicator"
    >
      <Coins className="size-4" aria-hidden />
      {formatTokens(balance)}
      {onDeep && <span className="font-medium">AI tokens</span>}
    </Link>
  )
}
