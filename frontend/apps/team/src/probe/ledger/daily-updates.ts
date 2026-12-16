import type { DeveloperDailySummary } from '@blacksmith/api'
import { LEDGER } from './ids'
import { PEOPLE, type PersonKey } from './people'

const PROJECT = { id: LEDGER.projectId, name: 'Ledger', code: 'LDG' }

interface DaySpec {
  who: PersonKey
  date: string
  shipped: string
  blocked?: string
  next: string
  level: number
}

function update({ who, date, shipped, blocked = '', next, level }: DaySpec): DeveloperDailySummary {
  const { id, name, email } = PEOPLE[who]
  const [first_name = '', last_name = ''] = name.split(' ')
  return {
    id: `update-${who}-${date}`,
    summary_date: date,
    shipped,
    blocked,
    next_up: next,
    developer_level: level,
    source_stats: {},
    generated_by_agent: 'adaeze',
    created_at: `${date}T19:00:00Z`,
    developer: { id: String(id), email, first_name, last_name, avatar_url: '' },
    project: PROJECT,
  }
}

/** The agent's write-up of each person's day on Ledger, newest first: what they shipped, what held them up, and what comes next. */
export const LEDGER_DAILY_UPDATES: DeveloperDailySummary[] = [
  update({
    who: 'daniel',
    date: '2026-12-01',
    shipped:
      'Reminder emails now carry the pay link (LDG-101). The agent wrote the template; Daniel caught that the link expired before the reminder went out and moved the expiry to the due date plus 30 days.',
    next: 'Run the reminder job against staging data and read three of the emails it sends.',
    blocked: 'LDG-107 waits on a decision: may a client pay less than half of an invoice?',
    level: 3,
  }),
  update({
    who: 'amara',
    date: '2026-12-01',
    shipped:
      'Reviewed and merged the cash forecast (#207). The reviewer sent LDG-102 back: the webhook marked an invoice paid twice when Stripe retried.',
    next: 'Decide how to split the QuickBooks sync, then pick up the Stripe link fixes.',
    level: 4,
  }),
  update({
    who: 'sofia',
    date: '2026-12-01',
    shipped:
      'Design review of the overdue invoices view (LDG-106): three notes for the agent, and the amounts now line up on the right.',
    next: 'Check the phone layout once the agent pushes, then approve or send it back.',
    level: 3,
  }),
  update({
    who: 'ines',
    date: '2026-12-01',
    shipped:
      "Invoice PDFs show the client's logo (LDG-105). The test cases found the logo squashed on wide images; Ines kept its shape and opened #211.",
    next: 'Retest the wide logo case, then hand it to review.',
    level: 2,
  }),
  update({
    who: 'kenji',
    date: '2026-12-01',
    shipped: 'Wrote the plan for mapping Ledger accounts to QuickBooks accounts (LDG-126), split into two tickets.',
    next: 'Start the account mapping screen.',
    level: 3,
  }),
  update({
    who: 'daniel',
    date: '2026-11-30',
    shipped:
      'Reminder schedule per client: three days before, on the day and a week after, each turned off on its own.',
    next: 'Put the pay link in the reminder email.',
    level: 3,
  }),
  update({
    who: 'ines',
    date: '2026-11-30',
    shipped: 'Logo upload on the client page, cropped to a square and stored once per client.',
    next: 'Draw the logo on the invoice PDF.',
    level: 2,
  }),
]
