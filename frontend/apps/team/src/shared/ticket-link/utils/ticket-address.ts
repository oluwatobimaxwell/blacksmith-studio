import type { Path } from '@/router/paths'
import { ticketHref } from './ticket-param'
import { ticketPage } from './ticket-page'

/** A ticket's own address: the drawer open on it over its project's board, or its sprint. `build` fills in the
 *  workspace and project. */
export function ticketAddress(
  build: (path: Path, params: Record<string, string>) => string,
  isFlow: boolean,
  task: { id: string; sprint?: string | null },
): string {
  const page = ticketPage(isFlow, task.sprint ?? '')
  return ticketHref(build(page.path, page.params), task.id)
}
