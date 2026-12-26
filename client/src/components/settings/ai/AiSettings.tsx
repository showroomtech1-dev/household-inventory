import { useAuth } from "../../../contexts/AuthContext"
import { FEATURES } from "../../../utils/ai"
import { AiCreditsAdminCard } from "./AiCreditsAdminCard"
import { AiCreditsCard } from "./AiCreditsCard"
import { AiKeysCard } from "./AiKeysCard"
import { AiUsageCard } from "./AiUsageCard"

export function AiSettings() {
  const { me } = useAuth()
  return (
    <div className="space-y-9">
      <p className="text-sm text-fg-muted">
        AI can help with three things:{" "}
        {Object.values(FEATURES)
          .map((f) => f.label.toLowerCase())
          .join(", ")}
        . It only fills in forms for you to check, and everything works without it.
      </p>
      <AiKeysCard scope="own" />
      <AiCreditsCard />
      {me?.isAdmin && (
        <>
          <AiKeysCard scope="platform" />
          <AiCreditsAdminCard />
          <AiUsageCard />
        </>
      )}
    </div>
  )
}
