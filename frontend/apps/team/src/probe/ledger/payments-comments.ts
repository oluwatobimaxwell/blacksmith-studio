import type { ArtifactThread, Comment } from '@blacksmith/api'
import { textBlock } from './artifact-blocks'
import { AGENT_ACTOR, personActor, personBrief, type PersonKey } from './people'

const DOC_ID = '7c1d9e40-2a6b-4f35-8d21-90ab12cd34ef'

/** "Payments: what must never happen", block by block, so its comments point at the lines they are about. */
export const PAYMENTS_BLOCKS = [
  textBlock('pay-never', 'heading', 'Never'),
  textBlock('pay-twice', 'bulletListItem', 'Charge a client twice for one invoice.'),
  textBlock('pay-remind', 'bulletListItem', 'Remind a client about an invoice they have paid.'),
  textBlock('pay-confirm', 'bulletListItem', 'Show a payment before Stripe confirms it.'),
  textBlock('pay-always', 'heading', 'Always'),
  textBlock('pay-event', 'bulletListItem', 'Keep the Stripe event that marked an invoice paid.'),
  textBlock('pay-why', 'bulletListItem', 'Say in plain words why a payment failed.'),
]

function comment(id: string, by: PersonKey | 'agent', body: string, at: string): Comment {
  const isAgent = by === 'agent'
  return {
    id,
    subject_type: 'ArtifactThread',
    subject_id: id,
    author_user: isAgent ? null : personBrief(by),
    author_agent_slug: isAgent ? 'maya' : '',
    author: isAgent ? AGENT_ACTOR : personActor(by),
    body,
    is_deleted: false,
    deleted_at: null,
    edited_at: null,
    created_at: at,
    updated_at: at,
  } as Comment
}

/** The comments on it: one the agent answered with a change to the text, waiting to be accepted, and a question
 *  between teammates. */
export const PAYMENTS_THREADS: ArtifactThread[] = [
  {
    id: 'thread-confirm',
    anchor: { block_id: 'pay-confirm' },
    quote: 'before Stripe confirms it',
    status: 'open',
    asks_agent: true,
    awaiting_agent: false,
    created_by: personActor('amara'),
    created_at: '2026-12-02T09:18:00Z',
    resolved_at: null,
    comments: [
      comment(
        'c-confirm-1',
        'amara',
        'Say how long the wait is, so support can tell a client.',
        '2026-12-02T09:18:00Z',
      ),
      comment(
        'c-confirm-2',
        'agent',
        'Stripe confirms within five seconds, and the invoice shows "Payment pending" until then. I added the wait to the line.',
        '2026-12-02T09:19:00Z',
      ),
    ],
    suggestions: [
      {
        id: 'suggestion-confirm',
        change: {
          block_id: 'pay-confirm',
          find: 'before Stripe confirms it',
          replace: 'before Stripe confirms it, up to five seconds after the client pays',
        },
        status: 'pending',
        made_by: AGENT_ACTOR,
        created_at: '2026-12-02T09:19:00Z',
        decided_at: null,
      },
    ],
  },
  {
    id: 'thread-twice',
    anchor: { block_id: 'pay-twice' },
    quote: 'twice for one invoice',
    status: 'open',
    asks_agent: false,
    awaiting_agent: false,
    created_by: personActor('sofia'),
    created_at: '2026-12-01T16:40:00Z',
    resolved_at: null,
    comments: [
      comment('c-twice-1', 'sofia', 'Does a partial refund and a new charge count as twice?', '2026-12-01T16:40:00Z'),
      comment(
        'c-twice-2',
        'daniel',
        'No, that is a new payment. I will add a line for refunds.',
        '2026-12-01T17:05:00Z',
      ),
    ],
    suggestions: [],
  },
] as ArtifactThread[]

/** The threads on an artifact: these on the payments doc, none on the others. */
export function threadsOn(documentId: string): ArtifactThread[] {
  return documentId === DOC_ID ? PAYMENTS_THREADS : []
}
