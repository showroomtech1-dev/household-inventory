import { Card } from "../../shared/Display"
import { Section } from "../../shared/Layout"
import { HouseholdDetails } from "./HouseholdDetails"
import { MembersCard } from "./MembersCard"
import { MyHouseholdsCard } from "./MyHouseholdsCard"

export function HouseholdSettings() {
  return (
    <div className="space-y-8">
      <MembersCard />
      <MyHouseholdsCard />
      <Section title="Details">
        <Card>
          <HouseholdDetails />
        </Card>
      </Section>
    </div>
  )
}
