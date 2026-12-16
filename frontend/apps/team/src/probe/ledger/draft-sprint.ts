import type { SprintStudio, StudioDraftRow } from '@blacksmith/api'
import { LEDGER } from './ids'
import { personId } from './people'

export const DRAFT_SPRINT_ID = 's8'

/** Sprint 8, being planned while Sprint 7 runs: getting paid sooner, ticket by ticket. */
export const LEDGER_DRAFT_SPRINT: SprintStudio = {
  id: DRAFT_SPRINT_ID,
  project_id: LEDGER.projectId,
  number: 8,
  code: 'S8',
  name: 'Get paid faster',
  goal: 'Cut the average time to payment from 21 days to 10, without chasing clients by hand.',
  brief:
    'Most late invoices are not disputed, they are forgotten. This sprint makes paying the easiest thing to do: a reminder that arrives at the right moment, a link that pays in two clicks, and a clear view of who owes what. Late fees stay off by default.',
  start_date: '2026-12-14',
  end_date: '2026-12-25',
  status: 'draft',
  updated_at: '2026-12-02T09:30:00Z',
  tasks: [
    {
      id: 'd-201',
      code: 'LDG-201',
      title: 'Smart reminder timing per client',
      description: 'Send each reminder when that client usually pays, learned from their last six invoices.',
      priority: 'high',
      domain: 'backend',
      status: 'draft',
      order: 1,
      assignee_user: personId('daniel'),
      depends_on: [],
    },
    {
      id: 'd-202',
      code: 'LDG-202',
      title: 'Pay in two clicks from the email',
      description: 'The reminder opens a page with the amount filled in and Apple Pay and card ready.',
      priority: 'high',
      domain: 'frontend',
      status: 'draft',
      order: 2,
      assignee_user: personId('sofia'),
      depends_on: ['d-201'],
    },
    {
      id: 'd-203',
      code: 'LDG-203',
      title: 'Who owes what, at a glance',
      description: 'An ageing report on the dashboard: current, 30, 60 and 90 days, by client.',
      priority: 'medium',
      domain: 'frontend',
      status: 'draft',
      order: 3,
      assignee_user: personId('amara'),
      depends_on: [],
    },
    {
      id: 'd-204',
      code: 'LDG-204',
      title: 'Record why a client paid late',
      description: 'A short note on each late invoice, so the reminders learn from it.',
      priority: 'medium',
      domain: 'database',
      status: 'draft',
      order: 4,
      assignee_user: personId('kenji'),
      depends_on: ['d-201'],
    },
    {
      id: 'd-205',
      code: 'LDG-205',
      title: 'Reminder copy that sounds human',
      description: 'Three tones, friendly, firm and final, written and tested with five clients.',
      priority: 'low',
      domain: 'design',
      status: 'draft',
      order: 5,
      assignee_user: personId('ines'),
      depends_on: [],
    },
    {
      id: 'd-206',
      code: 'LDG-206',
      title: 'Test cases for the payment page',
      description: 'Cards, wallets, partial amounts and expired links, on desktop and phone.',
      priority: 'medium',
      domain: 'qa',
      status: 'draft',
      order: 6,
      assignee_user: personId('daniel'),
      depends_on: ['d-202'],
    },
  ],
}

/** The draft as the sprints page lists it. */
export const LEDGER_DRAFT_ROW: StudioDraftRow = {
  id: DRAFT_SPRINT_ID,
  number: 8,
  name: LEDGER_DRAFT_SPRINT.name,
  goal: LEDGER_DRAFT_SPRINT.goal,
  status: 'draft',
  task_count: LEDGER_DRAFT_SPRINT.tasks.length,
  updated_at: LEDGER_DRAFT_SPRINT.updated_at,
}
