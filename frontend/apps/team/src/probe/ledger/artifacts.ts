import type { ProjectDocument } from '@blacksmith/api'
import type { BoardDocument } from '@blacksmith/whiteboard'
import { LEDGER } from './ids'
import { INVOICE_PAGE_URL } from './invoice-page'
import { PAYMENTS_BLOCKS } from './payments-comments'
import { PAYMENT_FLOW_BOARD } from './payment-flow-board'
import { AGENT_ACTOR, personActor, personBrief, type PersonKey } from './people'

interface ArtifactSpec {
  id: string
  kind: ProjectDocument['kind']
  kindLabel: string
  title: string
  summary: string
  body: string
  /** Who wrote it: a person, or the agent asked by one. */
  by: PersonKey
  isByAgent?: boolean
  isRead?: boolean
  updatedAt: string
  /** Drawn on a whiteboard instead of written as a doc. */
  board?: BoardDocument
  /** A page: the address its HTML is served at. */
  pageUrl?: string
  /** Its doc as blocks with ids of their own, for comments to point at. */
  blocks?: unknown[]
  /** The agent is at work on it, asked from inside it. */
  isAgentWorking?: boolean
}

/** What it is made in: a whiteboard, a page or a doc. */
function formatOf(spec: ArtifactSpec): { format: ProjectDocument['format']; label: string; editor: string } {
  if (spec.board) return { format: 'whiteboard', label: 'Whiteboard', editor: 'canvas' }
  if (spec.pageUrl) return { format: 'page', label: 'Page', editor: 'page' }
  return { format: 'doc', label: 'Doc', editor: 'doc' }
}

function artifact(spec: ArtifactSpec): ProjectDocument {
  const made = formatOf(spec)
  return {
    id: spec.id,
    project: LEDGER.projectId,
    kind: spec.kind,
    kind_display: spec.kindLabel,
    format: made.format,
    format_display: made.label,
    title: spec.title,
    summary: spec.summary,
    body: spec.body,
    content: spec.board ? { board: spec.board } : spec.blocks ? { blocks: spec.blocks } : {},
    content_origin: spec.blocks ? 'native' : 'agent',
    created_by_user: personBrief(spec.by).id,
    created_by: personBrief(spec.by),
    created_by_agent_slug: 'maya',
    is_read: spec.isRead ?? true,
    last_read_at: null,
    read_by: [],
    author: spec.isByAgent ? AGENT_ACTOR : personActor(spec.by),
    dated_on: null,
    date: spec.updatedAt.slice(0, 10),
    byline: personActor(spec.by),
    sprint: null,
    is_upcoming: false,
    file_url: spec.pageUrl ?? '',
    content_files: {},
    editor: made.editor,
    agent_working: spec.isAgentWorking ?? false,
    agent_waiting: false,
    original_name: '',
    content_type: '',
    size: 0,
    created_at: spec.updatedAt,
    updated_at: spec.updatedAt,
  }
}

const WEBHOOKS_BODY = `## The problem

Stripe sends an event again when Ledger takes more than a few seconds to answer. On 2 December it sent one payment 31 times, and each one failed on the same unique key.

## How it works now

1. The webhook saves the event's id before it does anything else.
2. An event it has already saved gets a \`200\` and nothing more.
3. The payment itself is recorded by a Celery task, so Stripe always hears back in time.

| Step | Where | Takes |
| --- | --- | --- |
| Check the signature | \`payments/webhooks.py\` | 2 ms |
| Save the event | \`payments/models.py\` | 8 ms |
| Record the payment | \`payments/tasks.py\` | up to 5 s, in the background |

## When a payment still fails

The task tries five times, a minute apart. After that the invoice shows **Payment needs a look**, and whoever sent the invoice gets an email.

## Decisions

- **Five tries.** Every failure we have seen cleared within three minutes.
- **Nothing is ever charged twice.** A retry only records a payment Stripe has already taken.
`

const REMINDERS_BODY = `## Goal

A client who has not paid is reminded without anyone at Ledger writing to them.

## When each reminder goes

- **Three days before** the due date
- **On the day** it is due
- **Weekly after**, until it is paid

## What we left out

Late fees. Most late invoices are forgotten, not disputed.
`

export const WEBHOOKS_ARTIFACT = artifact({
  id: '3f6a1c2e-5b7d-4e8f-9a10-2b3c4d5e6f70',
  kind: 'design_note',
  kindLabel: 'Design note',
  title: 'How payment webhooks work',
  summary: 'Why one payment failed 31 times, and how Ledger records each one exactly once.',
  body: WEBHOOKS_BODY,
  by: 'amara',
  isByAgent: true,
  isRead: false,
  updatedAt: '2026-12-02T09:26:00Z',
})

export const PAYMENT_FLOW_ARTIFACT = artifact({
  id: '8a2f4c61-3d9e-4b7a-a5c2-6e1f0d9b8c37',
  kind: 'design_note',
  kindLabel: 'Design note',
  title: 'How a Stripe payment reaches Ledger',
  summary: 'The payment webhook drawn end to end, with what happens when recording a payment keeps failing.',
  body: '',
  by: 'daniel',
  isByAgent: true,
  updatedAt: '2026-12-02T09:12:00Z',
  board: PAYMENT_FLOW_BOARD,
})

export const PAYMENTS_ARTIFACT = artifact({
  id: '7c1d9e40-2a6b-4f35-8d21-90ab12cd34ef',
  kind: 'requirements',
  kindLabel: 'Requirements',
  title: 'Payments: what must never happen',
  summary: 'A client is never charged twice, and a paid invoice never gets a reminder.',
  body: '## Never\n\n- Charge a client twice for one invoice.\n- Remind a client about an invoice they have paid.\n- Show a payment before Stripe confirms it.\n\n## Always\n\n- Keep the Stripe event that marked an invoice paid.\n- Say in plain words why a payment failed.\n',
  by: 'daniel',
  updatedAt: '2026-11-30T15:10:00Z',
  blocks: PAYMENTS_BLOCKS,
})

export const INVOICE_PAGE_ARTIFACT = artifact({
  id: '4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b8',
  kind: 'design_note',
  kindLabel: 'Design note',
  title: 'Pay an invoice from its link',
  summary: 'The page a client lands on from a payment link: the amount, what it is for, and one button.',
  body: '',
  by: 'sofia',
  isByAgent: true,
  updatedAt: '2026-12-02T08:50:00Z',
  pageUrl: INVOICE_PAGE_URL,
})

/** Ledger's artifacts, the latest first: plans, specs and notes the team and its agent wrote. */
export const LEDGER_ARTIFACTS: ProjectDocument[] = [
  WEBHOOKS_ARTIFACT,
  PAYMENT_FLOW_ARTIFACT,
  INVOICE_PAGE_ARTIFACT,
  artifact({
    id: '1b2c3d4e-6f70-4812-93a4-b5c6d7e8f901',
    kind: 'project_plan',
    kindLabel: 'Project plan',
    title: 'Reminder schedule',
    summary: 'When each reminder goes out, and what we decided to leave out.',
    body: REMINDERS_BODY,
    by: 'daniel',
    isByAgent: true,
    isAgentWorking: true,
    updatedAt: '2026-12-01T14:20:00Z',
  }),
  PAYMENTS_ARTIFACT,
  artifact({
    id: '9e8d7c6b-5a49-4382-a716-05f4e3d2c1b0',
    kind: 'goals',
    kindLabel: 'Goals & objectives',
    title: 'Get paid in ten days',
    summary: 'Cut the average time to payment from 21 days to 10 by the end of the year.',
    body: '## Goal\n\nCut the average time to payment from 21 days to 10.\n\n## How we will know\n\nThe dashboard shows the average for the last 30 days. We look at it every Monday.\n',
    by: 'amara',
    updatedAt: '2026-11-24T10:00:00Z',
  }),
  artifact({
    id: '5d4c3b2a-1908-47f6-b5e4-d3c2b1a09f8e',
    kind: 'reference',
    kindLabel: 'Reference',
    title: 'Brand and invoice style',
    summary: 'The logo, the colours and the wording every invoice uses.',
    body: '## Logo\n\nTop left, at its own shape, never wider than a third of the page.\n\n## Wording\n\nWrite to a person. "Your invoice is due on Friday", not "Payment is hereby requested".\n',
    by: 'sofia',
    updatedAt: '2026-11-20T09:30:00Z',
  }),
]

/** The ones kept in Ledger's repository. */
