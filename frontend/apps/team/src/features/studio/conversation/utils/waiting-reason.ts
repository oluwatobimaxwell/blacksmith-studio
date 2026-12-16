import type { TaskRun } from '@blacksmith/api'
import type { ActiveRun } from '@/api/hooks/tasks'

interface Input {
  run: TaskRun | null
  /** The ticket, and every run going on the project, from the same snapshot the working drawer reads: to name the
   *  other ticket the teammate is finishing first. Left out for a project session. */
  taskId?: string
  others?: readonly ActiveRun[]
  teammateName: string
}

const ROOM = 'It starts as soon as there is room to run it.'

/**
 * Why a run that was asked for has not started, or null when it is not
 * waiting. The teammate finishing another ticket first is the answer
 * worth naming; failing that, whatever the run itself said.
 */
export function waitingReason({ run, taskId, others = [], teammateName }: Input): string | null {
  if (run?.state !== 'queued') return null
  const busyWith = others.find(
    (other) => other.agentSlug === run.agent_slug && other.taskId !== taskId && other.state === 'running',
  )
  if (busyWith) return `${teammateName} is finishing ${busyWith.taskCode || 'another ticket'} first. ${ROOM}`
  return run.message || ROOM
}
