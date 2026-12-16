import { RotateCcw } from 'lucide-react'
import { Button, Flex } from '@blacksmith/ui-kit'
import { useResendInvite } from '@blacksmith/common'

/**
 * Sending the invite again — here rather than on a row in the list,
 * because a row carrying a menu is a row that cannot be a link, and
 * every row on the list is a link to this.
 */
export function ResendInvite({ orgId, enrollmentId }: { orgId: string; enrollmentId: string }) {
  const invite = useResendInvite(orgId)

  return (
    <Flex justify="flex-end">
      <Button
        variant="secondary"
        size="sm"
        leftIcon={<RotateCcw size={13} aria-hidden />}
        onClick={() => invite.resend(enrollmentId)}
        isLoading={invite.isPending}
      >
        Resend invite
      </Button>
    </Flex>
  )
}
