import { Trash2 } from 'lucide-react'
import type { Enrollment } from '@blacksmith/api'
import { Button, ConfirmModal, useDisclosure } from '@blacksmith/ui-kit'
import { useRemoveMember } from '@blacksmith/common'

interface RemoveFromWorkspaceProps {
  orgId: string
  member: Enrollment
  /** Where the reader goes once they are gone. */
  onRemoved: () => void
}

/** Taking them off the workspace, or revoking an invite they never accepted, after a confirm. */
export function RemoveFromWorkspace({ orgId, member, onRemoved }: RemoveFromWorkspaceProps) {
  const confirm = useDisclosure()
  const action = useRemoveMember({ orgId, member, onRemoved })
  const { isInvited, email } = action

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        ml="-14px"
        color="danger"
        _hover={{ bg: 'danger.soft' }}
        leftIcon={<Trash2 size={13} aria-hidden />}
        onClick={confirm.onOpen}
        isLoading={action.isPending}
      >
        {isInvited ? 'Revoke invite' : 'Remove from workspace'}
      </Button>
      <ConfirmModal
        isOpen={confirm.isOpen}
        onClose={confirm.onClose}
        onConfirm={action.remove}
        title={isInvited ? 'Revoke this invite?' : `Remove ${email}?`}
        confirmLabel={isInvited ? 'Revoke' : 'Remove'}
        intent="danger"
        isLoading={action.isPending}
        description={
          isInvited
            ? `The invite link for ${email} stops working straight away. You can invite them again at any time.`
            : `${email} loses access to this workspace and every project in it. Their record is kept, so inviting them again picks up where they left off.`
        }
      />
    </>
  )
}
