import { useShownTicket } from '../hooks/use-shown-ticket'
import { OpenTicketDrawer } from './open-ticket-drawer'

/** The one way a ticket opens, from anywhere in its project: in a drawer over the page. Mounted once for the project;
 *  the address says which ticket is open, and nothing of a ticket is read or followed while none is. */
export function TicketDrawer() {
  const taskId = useShownTicket()
  return taskId ? <OpenTicketDrawer taskId={taskId} /> : null
}
