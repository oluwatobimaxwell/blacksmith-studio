import type { TaskMessage, TaskRun } from '@blacksmith/api'
import {
  buildTicketChat,
  waitingRuns,
  type StepSpec,
  type TicketChat,
  type TicketChatSpec,
} from '../ledger/ticket-chat'
import { play, type Beat } from './play'
import { pushTaskWork } from './server-events'
import type { Scene } from './scene'
import { turnBeats, type RunOwner, type StepWait } from './turn-beats'

interface LiveTurn {
  /** The chat's ticket or session id, as the app asks for it. */
  chatId: string
  owner: RunOwner
  /** The chat whole: its turns before the live one, then the live one. */
  spec: TicketChatSpec
  /** What the teammate does in the live turn, to its last word. */
  steps: StepSpec[]
  /** Each command's output, run to its end. */
  outputs: Record<string, string>
  /** What a step sets off and waits for, by its call. */
  waits?: Record<string, StepWait>
  /** What follows the turn, such as its pull request opening; given the chat, to serve what it adds. */
  after?: (chat: TicketChat) => Beat[]
}

/** A chat whose last turn plays live: it opens on the turns before, with the teammate ready, and when someone writes
 *  the last turn's message, the teammate works it step by step, then is ready again. */
export function liveTurnScene({ chatId, owner, spec, steps, outputs, waits, after }: LiveTurn): Scene {
  const earlier = spec.turns.slice(0, -1)
  const live = spec.turns[spec.turns.length - 1]!
  const before = buildTicketChat({ ...spec, turns: earlier })
  const started = buildTicketChat({ ...spec, turns: [...earlier, { ...live, steps: [] }] })
  const run = started.runs[earlier.length]!
  // The session stays open between turns: the teammate waits for the next message.
  const waiting = waitingRuns(before.runs)
  const chat: TicketChat = {
    ...before,
    messages: [...before.messages],
    runs: waiting,
    outputs: { ...before.outputs, ...outputs },
  }

  return {
    chats: { [chatId]: chat },
    onMessage: (_chatId, body) => {
      const now = new Date().toISOString()
      const message: TaskMessage = {
        ...started.messages[started.messages.length - 1]!,
        body,
        created_at: now,
        delivered_at: now,
      }
      const startedAt = Date.now() + 900
      const moving: TaskRun = {
        ...run,
        state: 'running',
        steps: [],
        started_at: new Date(startedAt).toISOString(),
        created_at: new Date(startedAt).toISOString(),
      }
      const stamps: string[] = []
      play([
        [
          200,
          () => {
            chat.messages.push(message)
            pushTaskWork({ action: 'message', message, ...owner })
          },
        ],
        [
          700,
          () => {
            chat.runs.push(moving)
            pushTaskWork({ action: 'moved', run: moving, ...owner })
          },
        ],
        ...turnBeats({ runId: run.id, owner }, steps, outputs, stamps, waits),
        [
          800,
          () => {
            const done = steps.map((step, index) => ({
              seq: index + 1,
              at: stamps[index] ?? null,
              ref: '',
              kind: 'step' as const,
              ...step,
            }))
            const finished: TaskRun = { ...moving, steps: done, phase: 'ready' }
            chat.runs[chat.runs.length - 1] = finished
            pushTaskWork({ action: 'moved', run: finished, ...owner })
          },
        ],
        ...(after?.(chat) ?? []),
      ])
      return message
    },
  }
}
