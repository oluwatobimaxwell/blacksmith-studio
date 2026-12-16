import { ConfirmModal } from '@blacksmith/ui-kit'
import type { SignOutDialogState } from './use-sign-out'

/** "Sign out?", before it happens. */
export function SignOutDialog(props: SignOutDialogState) {
  return (
    <ConfirmModal
      {...props}
      title="Sign out?"
      description="You'll need to sign in again to get back to your work."
      confirmLabel="Sign out"
      intent="danger"
    />
  )
}
