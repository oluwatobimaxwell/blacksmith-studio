import type { Task, TaskRun } from '@blacksmith/api'
import { isEnding, isReplying, isSettingUp } from '../../conversation/utils/run-activity'

export interface StudioStatus {
  /** One line on where the session stands right now. */
  text: string
  /** Something is happening, a turn asked for waits for a machine, the teammate waits for a message, or nothing is
   *  open. */
  tone: 'working' | 'waiting' | 'ready' | 'idle'
}

/** A plain chat's, which runs nothing of its own to stand anywhere. */
export const PLAIN_CHAT_STATUS: StudioStatus = { text: 'Chat with the agent', tone: 'idle' }

interface Input {
  /** The ticket, which can be done; none for a chat with no ticket. */
  task: Pick<Task, 'status'> | null
  /** Its latest run, or as much of it as says where the session stands. */
  run: Pick<TaskRun, 'state' | 'phase' | 'kind' | 'end_asked_at'> | null
  names: { teammate: string; qa: string }
}

const DOING: Record<string, string> = {
  pull_request: 'is opening the pull request',
  qa: 'is writing test cases',
}

/** Where the ticket's or the chat's session stands, read off its run. */
export function studioStatus({ task, run, names }: Input): StudioStatus {
  if (run && (run.state === 'queued' || run.state === 'running')) {
    const name = run.kind === 'qa' ? names.qa : names.teammate
    // Asked for and not started: nothing is working yet, and saying so in green would say it was.
    if (run.state === 'queued') {
      return { text: run.kind in DOING ? `${name} is waiting to start` : 'Waiting for an agent computer', tone: 'waiting' }
    }
    if (run.kind in DOING) return { text: `${name} ${DOING[run.kind]}`, tone: 'working' }
    if (isEnding(run)) return { text: 'Ending the session and saving the work', tone: 'working' }
    if (isSettingUp(run)) return { text: 'Setting up the agent computer', tone: 'working' }
    return isReplying(run)
      ? { text: `${name} is working`, tone: 'working' }
      : { text: `${name} is ready`, tone: 'ready' }
  }
  if (task?.status === 'done') return { text: 'Done', tone: 'idle' }
  return { text: run ? 'Session ended' : 'Not started', tone: 'idle' }
}
