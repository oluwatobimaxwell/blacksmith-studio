import { SENTRY_ASK, SENTRY_STEPS } from '../ledger/chats/webhooks'
import { WEBHOOKS_SESSION_ID } from '../ledger/sessions/ticket-sessions'
import { liveTurnScene } from './live-turn'
import type { Scene } from './scene'

/** LDG-110, the failing payment webhooks: Amara asks what is failing, and the agent reads it in Sentry before the code. */
export function sentryCallScene(): Scene {
  return liveTurnScene({
    chatId: WEBHOOKS_SESSION_ID,
    owner: { task_id: null, session_id: WEBHOOKS_SESSION_ID },
    spec: {
      taskId: WEBHOOKS_SESSION_ID,
      owner: 'amara',
      teammate: 'tunde',
      branch: 'ldg-110',
      turns: [{ asked: SENTRY_ASK, at: '09:20', state: 'running', steps: [] }],
    },
    steps: SENTRY_STEPS,
    outputs: {},
  })
}
