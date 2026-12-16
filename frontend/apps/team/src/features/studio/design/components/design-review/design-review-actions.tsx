import { Check, Undo2 } from 'lucide-react'
import type { ChatTarget } from '@/api/hooks/chat'
import { Badge, Button, ConfirmModal, Flex } from '@blacksmith/ui-kit'
import { useDesignReviewDecision } from '../../hooks/use-design-review-decision'
import { approveDesignCopy } from '../../utils/approve-design'
import { sendBackName } from '../../utils/send-back'
import { DesignBarButton } from '../view/design-bar-button'
import { DesignChangesDrawer } from './design-changes-drawer'

interface Props {
  target: ChatTarget
  /** On the bar floating over the page: round icons, named on hover, said once already approved. Full width on the
   *  Now card. */
  inBar?: boolean
}

/** Approving the design, or sending it back for changes with the open notes, for whoever may decide: on the Now card
 *  while the design is the stage, and on the bar over the page, where the design is looked at. Notes are written with
 *  Note and Snip; sending back is what hands them to the teammate. */
export function DesignReviewActions({ target, inBar = false }: Props) {
  const decision = useDesignReviewDecision(target)
  if (inBar && !decision.canReview) return null
  const notes = decision.changes.openNoteCount
  return (
    <Flex gap={inBar ? '2px' : 'sm'} align="center">
      {inBar ? (
        <>
          <DesignBarButton
            label={decision.isApproved ? 'Approved' : 'Approve'}
            hint={decision.isApproved ? undefined : 'the design is ready'}
            icon={<Check size={15} aria-hidden />}
            color="success"
            isLoading={decision.isSaving}
            isDisabled={decision.isApproved}
            onClick={decision.approval.open}
          />
          <DesignBarButton
            label={sendBackName(notes)}
            hint={notes > 0 ? undefined : 'ask for changes'}
            icon={<Undo2 size={15} aria-hidden />}
            count={notes}
            onClick={decision.changes.open}
          />
        </>
      ) : (
        <>
          <Button
            size="sm"
            flex={1}
            variant="primary"
            leftIcon={<Check size={14} aria-hidden />}
            onClick={decision.approval.open}
            isLoading={decision.isSaving}
          >
            Approve design
          </Button>
          <Button
            size="sm"
            flex={1}
            variant="secondary"
            leftIcon={<Undo2 size={14} aria-hidden />}
            rightIcon={notes > 0 ? <Badge intent="warning">{notes}</Badge> : undefined}
            aria-label={sendBackName(notes)}
            onClick={decision.changes.open}
          >
            Send back
          </Button>
        </>
      )}
      <DesignChangesDrawer changes={decision.changes} isSaving={decision.isSaving} />
      <ConfirmModal
        isOpen={decision.approval.isOpen}
        onClose={decision.approval.close}
        onConfirm={decision.approval.send}
        isLoading={decision.isSaving}
        title="Approve the design?"
        description={approveDesignCopy(notes)}
        confirmLabel="Approve"
      />
    </Flex>
  )
}
