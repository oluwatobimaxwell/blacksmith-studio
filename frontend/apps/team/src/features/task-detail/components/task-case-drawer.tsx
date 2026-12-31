import { DrawerPanel } from '@blacksmith/ui-kit'
import { TaskCasePanel } from './task-case-panel'

interface Props {
  taskId: string
  /** The case open; none while the drawer is shut. */
  caseId: string | null
  onSelectCase: (caseId: string) => void
  onClose: () => void
}

/** A test case opened from a ticket, in a drawer of its own over the ticket's: Esc or its close shuts it alone, back
 *  onto the ticket. */
export function TaskCaseDrawer({ taskId, caseId, onSelectCase, onClose }: Props) {
  return (
    <DrawerPanel
      isOpen={caseId !== null}
      onClose={onClose}
      title="Test case"
      size="md"
      bodyProps={{ p: 0, display: 'flex', flexDirection: 'column', minH: 0 }}
    >
      {caseId && <TaskCasePanel taskId={taskId} caseId={caseId} onSelectCase={onSelectCase} />}
    </DrawerPanel>
  )
}
