import type { Message } from '@blacksmith/api'
import { buildAssistantMessage, buildUserMessage } from '@/__tests__/mocks/fixtures'

/** Amara sorting the backlog with the agent, before Sprint 8 is planned. */
export const LEDGER_BACKLOG_CHAT: Message[] = [
  buildUserMessage('What should we take on after Sprint 8?', { id: 'b-1', created_at: '2026-12-02T08:40:00Z' }),
  buildAssistantMessage(
    [
      'Recurring invoices first. Eleven clients are on retainers and someone retypes their invoice every month.',
      '',
      '- **LDG-120 Recurring invoices**: ready, about three days for Daniel.',
      '- **LDG-124 Invoice numbers per client**: do it with LDG-120, both touch numbering.',
      '- **LDG-122 Export to QuickBooks**: needs a decision on which accounts map where before anyone starts.',
    ].join('\n'),
    { id: 'b-2', created_at: '2026-12-02T08:41:00Z' },
  ),
  buildUserMessage('Split the QuickBooks one so the mapping is its own ticket.', {
    id: 'b-3',
    created_at: '2026-12-02T08:52:00Z',
  }),
  buildAssistantMessage(
    'Done. LDG-122 is now the export alone, and it waits on a new ticket for the account mapping, which I gave to Kenji. Both are in the backlog.',
    { id: 'b-4', created_at: '2026-12-02T08:53:00Z' },
  ),
]
