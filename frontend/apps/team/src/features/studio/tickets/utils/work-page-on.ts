import type { WorkPage } from './work-page-at'

/** The page the Tickets tab shows for one it was left on: on a Flow project the board, since it has no sprints or
 *  backlog to show; on sprints every sprint for a board it was left on, or for none. */
export function workPageOn(page: WorkPage | null, isFlow: boolean): WorkPage {
  if (isFlow) return { kind: 'board' }
  return page && page.kind !== 'board' ? page : { kind: 'sprints' }
}
