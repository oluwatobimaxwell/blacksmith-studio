import type { DesignNote } from '@blacksmith/api'
import { PROBE_SITE_URL } from '../environments'
import { personBrief } from '../people'
import { buildTicketChat, waitingRuns, type TicketChat, type TicketChatSpec } from '../ticket-chat'

interface NoteSpec {
  text: string
  state: DesignNote['state']
  width?: DesignNote['width']
  element: { selector: string; text: string; width: number; height: number; component: string }
  at: string
}

function note(spec: NoteSpec, index: number): DesignNote {
  const isMoved = spec.state !== 'open'
  return {
    id: `design-note-106-${index + 1}`,
    page_url: PROBE_SITE_URL,
    width: spec.width ?? 'desktop',
    text: spec.text,
    picture_url: '',
    source_url: '',
    drawing: null,
    element: spec.element,
    author: personBrief('sofia'),
    state: spec.state,
    moved_by: isMoved ? personBrief('sofia') : null,
    moved_at: isMoved ? '2026-12-02T09:18:00Z' : null,
    created_at: spec.at,
  }
}

const SPECS: NoteSpec[] = [
  {
    text: 'Right-align the amounts so the pounds and pence line up down the column.',
    state: 'addressed',
    element: {
      selector: 'table > tbody > tr > td.amount',
      text: '£7,070.00',
      width: 137,
      height: 57,
      component: 'AmountCell',
    },
    at: '2026-12-02T09:10:00Z',
  },
  {
    text: '“Remind all 7” emails seven clients at once. Ask before sending, and say who will get one.',
    state: 'open',
    element: {
      selector: 'main > header > button.primary',
      text: 'Remind all 7',
      width: 110,
      height: 36,
      component: 'RemindAllButton',
    },
    at: '2026-12-02T09:21:00Z',
  },
  {
    text: 'On a phone the table runs off the side. Stack each invoice as a card with the amount and days late on top.',
    state: 'open',
    width: 'phone',
    element: {
      selector: 'main > table',
      text: 'Client Invoice Amount Due Late',
      width: 343,
      height: 466,
      component: 'OverdueTable',
    },
    at: '2026-12-02T09:24:00Z',
  },
]

/** What Sofia said on the overdue view: one the agent has fixed for her to confirm, two still open. */
const NOTES: DesignNote[] = SPECS.map(note)

/** LDG-106: the agent built the overdue invoices view, and Sofia is reviewing its design on the branch's own environment. */
export function overdueViewSpec(taskId: string): TicketChatSpec {
  return {
    taskId,
    owner: 'sofia',
    teammate: 'ravi',
    branch: 'ldg-106',
    pr: {
      number: 212,
      checks: [
        ['lint', 'passed'],
        ['typecheck', 'passed'],
        ['frontend tests', 'passed'],
        ['build', 'passed'],
        ['preview', 'passed'],
      ],
    },
    design: { required: true, needed: true, result: '', reviews: [], notes: NOTES, can_review: true },
    turns: [
      {
        asked:
          'Build the overdue invoices view: oldest first, how late each is, when it was last reminded, and a way to remind one or all.',
        at: '08:40',
        state: 'succeeded',
        steps: [
          { line: 'reading `frontend/src/pages/invoices/invoices-page.tsx`' },
          { line: 'reading `frontend/src/components/invoice-table.tsx`' },
          { line: 'writing `frontend/src/pages/overdue/overdue-page.tsx`' },
          { line: 'writing `frontend/src/pages/overdue/components/overdue-table.tsx`' },
          { line: 'editing `frontend/src/router.tsx`' },
          { line: 'running `npm run test -- overdue`', ref: 'call-test' },
          {
            kind: 'said',
            line: 'The overdue view is in, oldest first, with a reminder button on each row and one for all of them.',
          },
        ],
      },
      {
        asked: 'Right-align the amounts.',
        at: '09:12',
        state: 'succeeded',
        steps: [
          { line: 'editing `frontend/src/pages/overdue/components/overdue-table.tsx`' },
          {
            kind: 'said',
            line: 'Amounts are right-aligned with tabular figures, so the pence line up. Deployed to the branch’s environment.',
          },
        ],
      },
    ],
  }
}

/** The chat under any id, a ticket's or a session's, its session still open: the agent waits for what Sofia says next. */
export function overdueViewChat(id: string): TicketChat {
  const built = buildTicketChat(overdueViewSpec(id))
  return { ...built, runs: waitingRuns(built.runs) }
}

export const OVERDUE_VIEW_CHAT = overdueViewChat('t-106')
