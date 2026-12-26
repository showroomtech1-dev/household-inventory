import { useSearchParams } from "react-router-dom"
import { AiSettings } from "../components/settings/ai/AiSettings"
import { AppSettings } from "../components/settings/AppSettings"
import { CategorySettings } from "../components/settings/CategorySettings"
import { HouseholdSettings } from "../components/settings/household/HouseholdSettings"
import { NotificationSettings } from "../components/settings/NotificationSettings"
import { ProfileSettings } from "../components/settings/ProfileSettings"
import { Page, PageHeader } from "../components/shared/Layout"
import { Tabs } from "../components/shared/Navigation"
import { useCan } from "../hooks/useCan"

const TABS = {
  profile: { label: "Profile", panel: ProfileSettings },
  household: { label: "Household", panel: HouseholdSettings },
  notifications: { label: "Notifications", panel: NotificationSettings },
  categories: { label: "Categories", panel: CategorySettings },
  ai: { label: "AI", panel: AiSettings },
  app: { label: "App", panel: AppSettings },
}
type Tab = keyof typeof TABS

export default function SettingsPage() {
  const [params, setParams] = useSearchParams()
  const can = useCan()
  const tabs = (Object.keys(TABS) as Tab[]).filter((t) => t !== "categories" || can("catalogue.manage"))
  const tab = tabs.find((t) => t === params.get("tab")) ?? "profile"
  const { panel: Panel } = TABS[tab]
  return (
    <Page narrow>
      <PageHeader title="Settings" />
      <Tabs label="Settings" value={tab} onChange={(t) => setParams(t === "profile" ? {} : { tab: t }, { replace: true })} options={tabs.map((value) => ({ value, label: TABS[value].label }))} data-cy="settings-tab" />
      <Panel />
    </Page>
  )
}
