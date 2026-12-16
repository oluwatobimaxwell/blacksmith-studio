import type { Message } from '@blacksmith/api'
import { buildAssistantMessage, buildUserMessage } from '@/__tests__/mocks/fixtures'

/** Amara planning Sprint 8 with the agent, the morning the draft was written. */
export const LEDGER_SPRINT_CHAT: Message[] = [
  buildUserMessage(
    'Clients take three weeks to pay us. Plan Sprint 8 around getting paid faster, and keep late fees out of it.',
    {
      id: 'm-1',
      created_at: '2026-12-02T09:12:00Z',
    },
  ),
  buildAssistantMessage(
    [
      'Most late invoices here are forgotten, not disputed, so I have built it around reminders and an easy way to pay. Six tickets, in order:',
      '',
      '1. **Smart reminder timing**: Daniel. Each reminder goes when that client usually pays.',
      '2. **Pay in two clicks**: Sofia, once the timing lands.',
      '3. **Who owes what**: you, an ageing report on the dashboard.',
      '4. **Why it was late**: Kenji.',
      '5. **Reminder copy**: Ines.',
      '6. **Payment page test cases**: Daniel.',
      '',
      'It fits the two weeks with a day to spare. Late fees stay off.',
    ].join('\n'),
    { id: 'm-2', created_at: '2026-12-02T09:13:00Z' },
  ),
  buildUserMessage('Good. Add what each ticket waits on, and write the brief.', {
    id: 'm-3',
    created_at: '2026-12-02T09:20:00Z',
  }),
  buildAssistantMessage(
    'Done. The payment page waits on the reminder timing, the late-payment notes wait on it too, and the test cases wait on the payment page. The brief is in the document.',
    { id: 'm-4', created_at: '2026-12-02T09:21:00Z' },
  ),
]
