import { useBlocker } from "react-router-dom"
import { ConfirmDialog } from "./Modal"

/** Asks before leaving a form with changes. `when` is read at the moment of leaving, so a save can switch it off first. */
export function UnsavedChangesGuard({ when }: { when: () => boolean }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname && when())
  return (
    <ConfirmDialog
      open={blocker.state === "blocked"}
      title="Leave without saving?"
      message="What you've changed here will be lost."
      confirmLabel="Leave"
      cancelLabel="Keep editing"
      destructive
      onCancel={() => blocker.reset?.()}
      onConfirm={() => blocker.proceed?.()}
    />
  )
}
