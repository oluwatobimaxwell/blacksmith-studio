import { Path } from '@/router/paths'
import type { BuildPathApi } from '@/router/use-build-path'

/** The address's ticket the studio puts in its composer, to be started there; apart from `ticket`, the one open in the
 *  Tickets tab. */
export const START_TICKET_PARAM = 'start'

/** Where a ticket no chat has worked yet goes: the studio, with the ticket waiting in its composer. */
export function ticketStudioHref(p: BuildPathApi, taskId: string): string {
  return `${p.build(Path.ProjectStudio)}?${new URLSearchParams({ [START_TICKET_PARAM]: taskId })}`
}
