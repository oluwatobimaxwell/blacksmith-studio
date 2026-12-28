import { Path } from '@/router/paths'

/** The page a ticket's own address opens it over: a Flow project's board, else its sprint. */
export function ticketPage(isFlow: boolean, sprintId: string): { path: Path; params: Record<string, string> } {
  return isFlow ? { path: Path.FlowBoard, params: {} } : { path: Path.SprintDetail, params: { sprintId } }
}
