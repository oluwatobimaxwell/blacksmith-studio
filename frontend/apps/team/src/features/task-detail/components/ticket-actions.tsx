import { MoreHorizontal } from 'lucide-react'
import { ActionMenu, IconButton } from '@blacksmith/ui-kit'
import { FlowBlockModal } from '@/features/flow'
import { SprintPickerModal } from '@/shared/components/sprint-picker-modal'
import { useTicketMenu } from '../hooks/use-ticket-menu'
import type { TaskView } from '../hooks/use-task-view'

interface Props {
  view: TaskView
  /** Where to go once the ticket no longer exists. */
  onDeleted: () => void
}

/** The ticket's menu in its bar, with the move picker and the delete and block prompts it opens. */
export function TicketActions({ view, onDeleted }: Props) {
  const menu = useTicketMenu(view, onDeleted)
  if (!menu) return null
  const { move } = menu
  return (
    <>
      <ActionMenu
        placement="bottom-end"
        trigger={
          <IconButton
            aria-label="Ticket actions"
            icon={<MoreHorizontal size={15} aria-hidden />}
            size="sm"
            variant="ghost"
          />
        }
        items={menu.items}
        listProps={{ minW: '240px' }}
      />
      {menu.deleteDialog}
      <FlowBlockModal prompt={menu.blockPrompt} />
      <SprintPickerModal
        isOpen={move.isOpen}
        onClose={move.close}
        onPick={move.moveTo}
        title="Move ticket"
        confirmLabel="Move"
        helper="It keeps its code, status and people, and goes to the end of that sprint."
        excludeSprintId={move.excludeSprintId}
        isPicking={move.isMoving}
        error={move.error}
      />
    </>
  )
}
