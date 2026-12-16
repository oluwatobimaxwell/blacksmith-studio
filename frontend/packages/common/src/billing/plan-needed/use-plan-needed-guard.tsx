import { useCallback, type ReactNode } from 'react'
import { useDisclosure } from '@blacksmith/ui-kit'
import { PlanNeededDialog } from './plan-needed-dialog'
import { useWriteBlock } from './use-write-block'

export interface PlanNeededGuard {
  /** Wraps a button's handler: it runs as normal, or opens the
   *  plan-needed dialog instead when the workspace can't make anything new. */
  guard: (open: () => void) => () => void
  /** Whether the workspace is blocked right now. */
  isBlocked: boolean
  /** The dialog the guard opens; render it once beside the buttons. */
  dialog: ReactNode
}

/** For a button that opens a form the workspace can't send while its
 *  trial has ended or a payment is overdue: say so on the click, before
 *  anyone fills the form in. `action` is said after "to": "invite people". */
export function usePlanNeededGuard(workspaceId: string | undefined, action: string): PlanNeededGuard {
  const { block } = useWriteBlock(workspaceId)
  const notice = useDisclosure()
  const isBlocked = block !== ''
  const guard = useCallback((open: () => void) => (isBlocked ? notice.onOpen : open), [isBlocked, notice.onOpen])
  const dialog = <PlanNeededDialog isOpen={notice.isOpen} onClose={notice.onClose} block={block} action={action} />
  return { guard, isBlocked, dialog }
}
