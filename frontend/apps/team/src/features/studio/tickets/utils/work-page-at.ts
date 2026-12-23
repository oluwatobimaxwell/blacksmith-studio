import { matchPath } from 'react-router-dom'
import { Path } from '@/router/paths'

/** A page of the project's work the Tickets tab opens in place: every sprint, the backlog, a sprint, a Flow project's
 *  board, or a ticket, which opens whole over them. */
export type WorkPage =
  | { kind: 'sprints' }
  | { kind: 'backlog' }
  | { kind: 'sprint'; sprintId: string }
  | { kind: 'board' }
  | { kind: 'ticket'; taskId: string }

/** The page of the work an address opens in the tab; none for one it has no page for, such as a sprint's plan or a
 *  new task, which open in the app itself. */
export function workPageAt(pathname: string): WorkPage | null {
  if (matchPath(Path.TaskNew, pathname)) return null
  const ticket = matchPath(Path.TaskDetail, pathname)
  if (ticket?.params.taskId) return { kind: 'ticket', taskId: ticket.params.taskId }
  const sprint = matchPath(Path.SprintDetail, pathname)
  if (sprint?.params.sprintId) return { kind: 'sprint', sprintId: sprint.params.sprintId }
  if (matchPath(Path.Sprints, pathname)) return { kind: 'sprints' }
  if (matchPath(Path.Backlog, pathname)) return { kind: 'backlog' }
  if (matchPath(Path.FlowBoard, pathname)) return { kind: 'board' }
  return null
}
