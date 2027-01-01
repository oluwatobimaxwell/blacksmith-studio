import type { StopReasonEnum } from '@blacksmith/api'

/** What the chat says when a session was ended for it rather than by its own work, by why. */
export function sessionStopCopy(reason: StopReasonEnum, teammateName: string): string {
  if (reason === 'unresponsive') {
    return `${teammateName}'s computer stopped responding for 30 seconds, so the session was ended. Everything written so far is saved on the branch, and your next message starts on a fresh agent computer.`
  }
  return 'The session lost its connection while ending, so it was stopped for you. Everything written so far is saved on the branch.'
}
