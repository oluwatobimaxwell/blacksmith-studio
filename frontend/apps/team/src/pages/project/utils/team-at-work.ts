import pluralize from 'pluralize'
import type { Task, Teammate } from '@blacksmith/api'
import type { ActiveRun } from '@blacksmith/common/queries/tasks'
import { RunSet } from '@/shared/components/run-drawer/run-set'
import { isOpenTask } from '@/shared/utils'

export type TeammateActivity = 'working' | 'queued' | 'idle' | 'person'

/** One person or the agent on the project, and what they are doing now. */
export interface TeamAtWorkRow {
  id: string
  name: string
  role: string
  avatarUrl: string | undefined
  initials: string
  isYou: boolean
  activity: TeammateActivity
  /** What they are on: "Writing PAY-15 Receipt emails", "2 tasks open". */
  doing: string
}

/** The most the overview lists. */
const TEAM_AT_WORK_LIMIT = 5

const ORDER: Record<TeammateActivity, number> = { working: 0, queued: 1, person: 2, idle: 3 }

/** A person's open work on the sprint, counted. */
function openWork(tasks: Task[], userId: number | null): string {
  const open = tasks.filter((task) => task.assignee_user === userId && isOpenTask(task))
  return open.length ? `${pluralize('task', open.length, true)} open` : 'Nothing open on this sprint'
}

/** What the agent is on across every ticket it is writing: the one ticket, how many when several, or the one waiting
 *  its turn. */
function agentDoing(runs: RunSet): Pick<TeamAtWorkRow, 'activity' | 'doing'> {
  const { running, head } = runs
  if (running.length > 1) return { activity: 'working', doing: `Writing ${pluralize('ticket', running.length, true)}` }
  if (!head) return { activity: 'idle', doing: 'Not on a ticket right now' }
  if (runs.isWaiting) return { activity: 'queued', doing: `Waiting to start ${head.taskCode} ${head.taskTitle}` }
  return { activity: 'working', doing: `Writing ${head.taskCode} ${head.taskTitle}` }
}

/**
 * The project's people and the agent as they are now: the agent says what it is writing, a person shows how much they
 * have open. The reader comes first, then those at work, five at most.
 */
export function teamAtWork(teammates: Teammate[], runs: ActiveRun[], tasks: Task[]): TeamAtWorkRow[] {
  const agent = teammates.find((mate) => mate.kind === 'agent')
  return [...(agent ? [agent] : []), ...teammates.filter((mate) => mate.kind === 'human')]
    .map((mate): TeamAtWorkRow => {
      const base = {
        id: mate.id,
        name: mate.is_you ? 'You' : mate.name,
        role: mate.role,
        avatarUrl: mate.avatar_url || undefined,
        initials: mate.initials,
        isYou: mate.is_you,
      }
      if (mate.kind === 'human') return { ...base, activity: 'person', doing: openWork(tasks, mate.user_id ?? null) }
      return { ...base, ...agentDoing(new RunSet(runs)) }
    })
    .sort((a, b) => Number(b.isYou) - Number(a.isYou) || ORDER[a.activity] - ORDER[b.activity])
    .slice(0, TEAM_AT_WORK_LIMIT)
}
