import { BacklogBoard, useBacklogPage } from '@/pages/backlog'

/** The backlog, as its own page has it, in the Tickets tab. */
export function WorkBacklog() {
  return <BacklogBoard page={useBacklogPage()} />
}
