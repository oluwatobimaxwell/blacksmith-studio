import type { TaskRun } from '@blacksmith/api'

type MaybeRun = Pick<TaskRun, 'state' | 'phase'> | null | undefined

/** The session phase while it waits for the developer's next message. */
const READY_PHASE = 'ready'
const PREPARING_PHASE = 'preparing'

const phaseOf = (run: NonNullable<MaybeRun>): string => run.phase as string

/** The session was asked to end and has not yet: it is stopping its reply and saving the work. */
export function isEnding(run: Pick<TaskRun, 'state' | 'end_asked_at'> | null | undefined): boolean {
  return isSessionLive(run) && Boolean(run?.end_asked_at)
}

/** A session is open: its sandbox is set up or being set up. */
export function isSessionLive(run: Pick<TaskRun, 'state'> | null | undefined): boolean {
  return run?.state === 'queued' || run?.state === 'running'
}

/** The session is still being set up: waiting for a machine, or preparing the sandbox. */
export function isSettingUp(run: MaybeRun): boolean {
  if (!run) return false
  return run.state === 'queued' || (run.state === 'running' && phaseOf(run) === PREPARING_PHASE)
}

/** The teammate is answering right now, rather than waiting for a message or setting up. */
export function isReplying(run: MaybeRun): boolean {
  if (!run || run.state !== 'running') return false
  const phase = phaseOf(run)
  return phase !== READY_PHASE && phase !== PREPARING_PHASE
}
