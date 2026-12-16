import { remindersSpec } from '../ledger/chats/reminders'
import { REMINDERS_SESSION_ID } from '../ledger/sessions/ticket-sessions'
import { liveTurnScene } from './live-turn'
import type { Scene } from './scene'

const REMINDERS_SPEC = remindersSpec(REMINDERS_SESSION_ID)
const PYTEST = REMINDERS_SPEC.outputs?.['call-pytest'] ?? ''
const LIVE = REMINDERS_SPEC.turns[REMINDERS_SPEC.turns.length - 1]

/** LDG-101 with the agent's first turn done; Daniel asks for the schedule, and the agent works it live. */
export function ticketTurnScene(): Scene {
  return liveTurnScene({
    chatId: REMINDERS_SESSION_ID,
    owner: { task_id: null, session_id: REMINDERS_SESSION_ID },
    spec: REMINDERS_SPEC,
    steps: [
      ...(LIVE?.steps ?? []),
      {
        kind: 'said',
        line: 'All 46 tests pass. Each client now has a reminder schedule, and one beat task sends whatever is due at 8 each morning. Pushed to `ldg-101`.',
      },
    ],
    outputs: {
      ...REMINDERS_SPEC.outputs,
      // The tests, run to the end.
      'call-pytest': [
        PYTEST,
        'invoices/tests/test_reminders.py ........          [ 70%]',
        'invoices/tests/test_views.py ..............        [100%]',
        '',
        '==================== 46 passed in 3.41s ====================',
      ].join('\n'),
    },
  })
}
