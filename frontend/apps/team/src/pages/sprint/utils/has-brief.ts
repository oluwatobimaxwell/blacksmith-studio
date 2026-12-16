import type { Sprint } from '@blacksmith/api'

/** Whether the sprint has anything to read in its brief: its goal or the brief itself. */
export const hasBrief = (sprint: Pick<Sprint, 'goal' | 'brief'>) => Boolean(sprint.goal || sprint.brief.trim())
