import type { TaskRun } from '@blacksmith/api'
import { isReplying, isSessionLive, isSettingUp } from './run-activity'

/** How a turn stands: waiting for a machine, being set up, replying, or settled. */
export type TurnStatus = 'queued' | 'setting-up' | 'replying' | 'idle'

/** Who speaks in a turn: the chat's teammate, or the QA engineer writing test cases. */
export type TurnSpeaker = 'teammate' | 'qa'

/** What a turn shows of how it stands, read off the run it is part of. */
export interface TurnState {
  speaker: TurnSpeaker
  status: TurnStatus
  /** Its session is open, so its questions and steps can still be acted on. */
  isLive: boolean
}

/** A run's turn state: who speaks, how it stands, and whether its session is open. */
export function turnStateOf(run: TaskRun): TurnState {
  const status: TurnStatus =
    run.state === 'queued' ? 'queued' : isSettingUp(run) ? 'setting-up' : isReplying(run) ? 'replying' : 'idle'
  return { speaker: run.kind === 'qa' ? 'qa' : 'teammate', status, isLive: isSessionLive(run) }
}
