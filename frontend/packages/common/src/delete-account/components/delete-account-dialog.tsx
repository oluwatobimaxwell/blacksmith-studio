import { UserX } from 'lucide-react'
import { Button, Dialog, Flex } from '@blacksmith/ui-kit'
import type { DeleteAccount } from '../hooks/use-delete-account'
import { ConfirmDeletionStep } from './confirm-deletion-step'
import { LeaveReasonStep } from './leave-reason-step'

const FORM_ID = 'delete-account'

/** Deleting the account in two steps: why they are leaving, then what it does and a typed confirmation. */
export function DeleteAccountDialog({
  account,
  consequences,
}: {
  account: DeleteAccount
  consequences: readonly string[]
}) {
  const isWhy = account.step === 'why'
  return (
    <Dialog
      isOpen={account.dialog.isOpen}
      onClose={account.dialog.onClose}
      size="lg"
      icon={<UserX size={16} aria-hidden />}
      title={isWhy ? "We're sorry to see you go" : 'Delete your account?'}
      description={isWhy ? 'Before you leave, tell us why. It helps us make this better.' : 'Step 2 of 2'}
      footer={
        <Flex gap="sm" justify="flex-end" w="full">
          {isWhy ? (
            <>
              <Button variant="subtle" onClick={account.dialog.onClose}>
                Keep my account
              </Button>
              <Button variant="primary" onClick={account.next}>
                Continue
              </Button>
            </>
          ) : (
            <>
              <Button variant="subtle" onClick={account.back} isDisabled={account.isSending}>
                Back
              </Button>
              <Button
                type="submit"
                form={FORM_ID}
                variant="danger"
                isDisabled={!account.canConfirm}
                isLoading={account.isSending}
              >
                Delete my account
              </Button>
            </>
          )}
        </Flex>
      }
    >
      <form id={FORM_ID} onSubmit={account.submit} noValidate>
        {isWhy ? (
          <LeaveReasonStep account={account} />
        ) : (
          <ConfirmDeletionStep account={account} consequences={consequences} />
        )}
      </form>
    </Dialog>
  )
}
