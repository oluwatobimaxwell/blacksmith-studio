import { DrawerPanel } from '@blacksmith/ui-kit'
import type { ChatTarget } from '@/api/hooks/chat'
import { StudioQaCaseDetail } from '../qa/studio-qa-case-detail'
import { StudioQaCaseNav } from '../qa/studio-qa-case-nav'

interface Props {
  target: ChatTarget
  /** The case open; none while the drawer is shut. */
  caseId: string | null
  onOpenCase: (caseId: string) => void
  onClose: () => void
}

/** One test case whole, in a drawer over the Test cases tab: its steps, what should happen, its proof and its mark,
 *  with the case before and after it at the foot. */
export function TestCaseDrawer({ target, caseId, onOpenCase, onClose }: Props) {
  return (
    <DrawerPanel
      isOpen={caseId !== null}
      onClose={onClose}
      title="Test case"
      size="md"
      footer={caseId && <StudioQaCaseNav target={target} caseId={caseId} onOpenCase={onOpenCase} />}
    >
      {caseId && <StudioQaCaseDetail target={target} caseId={caseId} />}
    </DrawerPanel>
  )
}
