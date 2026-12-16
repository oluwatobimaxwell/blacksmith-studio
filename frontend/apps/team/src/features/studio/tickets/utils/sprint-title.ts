import type { Sprint } from '@blacksmith/api'
import { sprintCode } from '@blacksmith/common'

/** What a sprint's tickets are headed by: its name, the backlog by name. */
export const sprintTitle = (sprint: Sprint) => (sprint.is_backlog ? 'Backlog' : sprint.name)

/** A sprint's code, as S06; none for the backlog. */
export const sprintCodeOf = (sprint: Sprint) => (sprint.is_backlog ? '' : sprintCode(sprint.number))

/** Where a sprint's tickets are, for a sentence: " in the backlog", " in this sprint". */
export const sprintPlace = (sprint: Sprint) => (sprint.is_backlog ? ' in the backlog' : ' in this sprint')
