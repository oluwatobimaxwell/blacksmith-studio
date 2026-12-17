import { DeleteAccountCard } from './components/delete-account-card'
import { DeleteAccountDialog } from './components/delete-account-dialog'
import { useDeleteAccount } from './hooks/use-delete-account'

export type DeleteAccountSectionProps = {
  /** What deleting removes, in a sentence, before the grace period is named. */
  summary: string
  /** What is erased once the grace period ends, line by line, shown before they confirm. */
  consequences: readonly string[]
}

/** Deleting your own account: the card that starts it, and the two-step dialog. The account waits out a grace
 *  period, and signing in during it keeps the account. */
export function DeleteAccountSection({ summary, consequences }: DeleteAccountSectionProps) {
  const account = useDeleteAccount()
  return (
    <>
      <DeleteAccountCard summary={summary} graceDays={account.graceDays} onDelete={account.dialog.onOpen} />
      <DeleteAccountDialog account={account} consequences={consequences} />
    </>
  )
}
