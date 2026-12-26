import { Alert } from "../shared/Alert"

/** What the AI couldn't make out, so nothing goes missing without a word. */
export function Unclear({ lines }: { lines: string[] }) {
  if (!lines.length) return null
  return (
    <Alert tone="warning">
      <p className="font-semibold">Not sure about these, so they were left out:</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-4 break-words">
        {lines.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
    </Alert>
  )
}
