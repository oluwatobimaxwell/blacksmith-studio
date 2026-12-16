import type { TaskRun } from '@blacksmith/api'
import { buildTicketChat, type TicketChat, type TicketChatSpec } from '../ledger/ticket-chat'
import type { Beat } from './play'
import { pushTaskLive, pushTaskWork } from './server-events'
import type { RunOwner } from './turn-beats'

interface PullRequestOpening {
  /** The chat as the scene serves it, to which the run and the pull request are added. */
  chat: TicketChat
  owner: RunOwner
  /** The chat whole, one of its turns the pull request's, with the pull request's checks. */
  spec: TicketChatSpec
  /** Once it is open: anything else that names it, such as the session. */
  onOpened?: () => void
}

/** The teammate opening the chat's pull request after its turn: the run working on it, then the run done with the
 *  pull request's number and the pull request with its checks. */
export function pullRequestBeats({ chat, owner, spec, onOpened }: PullRequestOpening): Beat[] {
  const whole = buildTicketChat(spec)
  let opening = whole.runs.find((run) => run.kind === 'pull_request')!
  return [
    [
      1500,
      () => {
        const now = new Date().toISOString()
        opening = { ...opening, created_at: now, started_at: now, ended_at: new Date(Date.now() + 2_600).toISOString() }
        const running: TaskRun = { ...opening, state: 'running', phase: 'writing', ended_at: null }
        chat.runs.push(running)
        pushTaskWork({ action: 'moved', run: running, ...owner })
      },
    ],
    [
      2600,
      () => {
        chat.runs[chat.runs.length - 1] = opening
        chat.pr = whole.pr
        onOpened?.()
        pushTaskWork({ action: 'moved', run: opening, ...owner })
        pushTaskLive({ action: 'pull_request', pull_request: whole.pr, ...owner })
      },
    ],
  ]
}
