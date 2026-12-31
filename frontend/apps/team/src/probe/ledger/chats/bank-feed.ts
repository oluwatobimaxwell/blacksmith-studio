import { buildTicketChat, type TicketChatSpec } from '../ticket-chat'

const QUESTION = {
  question: 'How should a bank payment find its invoice?',
  context:
    'The feed gives each payment an amount, a date, the payer’s name and a free-text reference. About two in three clients put the invoice number in the reference; the rest do not.',
  answer: 'choose',
  recommended: 'Reference first, then amount',
  options: [
    {
      label: 'Reference first, then amount',
      detail:
        'Match the invoice number in the reference. When there is none, take the one open invoice of that client with that exact amount, and leave anything else for a person.',
      example:
        'match = by_reference(payment) or by_amount(payment, client)\nif match is None:\n    payment.status = Payment.Status.NEEDS_REVIEW',
      example_language: 'python',
    },
    {
      label: 'Reference only',
      detail:
        'Only the invoice number counts. Nothing is ever matched wrongly, but a third of payments wait for someone to match them by hand.',
      example: 'match = by_reference(payment)',
      example_language: 'python',
    },
    {
      label: 'Closest match',
      detail:
        'Score every open invoice on amount, name and date, and take the best above a threshold. Matches the most, and sometimes the wrong one.',
      example:
        'match = max(open_invoices, key=lambda invoice: score(payment, invoice))\nif score(payment, match) < 0.8:\n    match = None',
      example_language: 'python',
    },
  ],
}

/** LDG-103: Sofia asked the agent to mark invoices paid from the bank feed, and it needs one decision first. */
export const BANK_FEED_CHAT = buildTicketChat(bankFeedSpec('t-103'))

/** The chat as asked under any id: a ticket's or a session's. */
export function bankFeedSpec(taskId: string): TicketChatSpec {
  return {
    taskId,
    owner: 'sofia',
    teammate: 'maya',
    branch: 'ldg-103',
    turns: [
      {
        asked:
          'Mark an invoice paid when its payment shows up in the bank feed. The feed client is already in `banking/feed.py`.',
        at: '09:02',
        state: 'running',
        steps: [
          { line: 'reading `banking/feed.py`' },
          { line: 'reading `invoices/models.py`' },
          { line: 'searching for `reference`' },
          { line: 'reading `banking/tests/fixtures/feed_december.json`' },
          {
            kind: 'said',
            line: 'The feed is wired up and each payment carries a reference. Before I write the matching, one decision is yours.',
          },
          { kind: 'ask', line: JSON.stringify(QUESTION), ref: 'call-ask-match' },
        ],
      },
    ],
  }
}
