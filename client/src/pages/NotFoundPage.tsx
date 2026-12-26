import { ButtonLink } from "../components/shared/Button"
import { Page, PageHeader } from "../components/shared/Layout"

export default function NotFoundPage() {
  return (
    <Page narrow>
      <PageHeader title="There's nothing here" description="The link may be old, or the record was deleted." />
      <ButtonLink to="/">Go home</ButtonLink>
    </Page>
  )
}
