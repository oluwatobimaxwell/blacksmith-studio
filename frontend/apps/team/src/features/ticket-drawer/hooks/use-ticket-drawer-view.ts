import { useTaskDetailsRail, useTaskView, type TaskChat } from '@/features/task-detail'
import { useTicketDrawerPick } from '@/stores'
import { useTicketDrawer } from '@/shared/ticket-link'
import { useTicketSteps } from './use-ticket-steps'

/** The ticket open in the drawer, as its view shows it, with its facts' rail, and "Add to chat" when the chat under it
 *  takes tickets, which closes the drawer onto that chat. */
export function useTicketDrawerView(taskId: string) {
  const { close } = useTicketDrawer()
  const view = useTaskView(taskId)
  const rail = useTaskDetailsRail()
  const pick = useTicketDrawerPick()
  const steps = useTicketSteps(view.neighbours)
  const { task } = view
  const chat: TaskChat | undefined =
    task && pick
      ? {
          label: 'Add to chat',
          add: () => {
            pick(task)
            close()
          },
        }
      : undefined
  return { close, view, rail, chat, steps }
}
