import { DrawerPanel } from '@blacksmith/ui-kit'
import { TaskDetailContent } from '@/features/task-detail'
import { useTicketDrawerView } from '../hooks/use-ticket-drawer-view'
import { TicketDrawerBar } from './ticket-drawer-bar'
import { TicketDrawerTitle } from './ticket-drawer-title'

/** The ticket open in the drawer, whole, with "Add to chat" when a chat that takes tickets is under it. */
export function OpenTicketDrawer({ taskId }: { taskId: string }) {
  const drawer = useTicketDrawerView(taskId)
  return (
    <DrawerPanel
      isOpen
      onClose={drawer.close}
      maxW="1120px"
      header="toolbar"
      title={drawer.view.task && <TicketDrawerTitle code={drawer.view.task.code} steps={drawer.steps} />}
      titleEnd={
        <TicketDrawerBar
          view={drawer.view}
          isRailOpen={drawer.rail.isOpen}
          onToggleRail={drawer.rail.toggle}
          onDeleted={drawer.close}
        />
      }
      bodyProps={{ p: 0, display: 'flex', flexDirection: 'column', minH: 0 }}
    >
      <TaskDetailContent view={drawer.view} isRailOpen={drawer.rail.isOpen} chat={drawer.chat} />
    </DrawerPanel>
  )
}
