import type { Sprint, Task } from '@blacksmith/api'
import { buildSprint } from '@/__tests__/mocks/fixtures'
import { buildTicket } from './build-ticket'
import { LEDGER } from './ids'

/** The project's backlog, a sprint of its own that never runs. */
export const LEDGER_BACKLOG: Sprint = buildSprint({
  id: LEDGER.backlogId,
  project: LEDGER.projectId,
  number: 0,
  code: 'BL',
  name: 'Backlog',
  goal: '',
  status: 'planned',
})

/** Work waiting for a sprint: ideas the team has agreed to, not yet planned. */
export const LEDGER_BACKLOG_TICKETS: Task[] = [
  {
    number: 120,
    title: 'Recurring invoices for retainers',
    domain: 'backend',
    priority: 'high',
    person: 'daniel',
    teammate: 'tunde',
  },
  {
    number: 121,
    title: 'Totals in each currency on the dashboard',
    domain: 'frontend',
    priority: 'medium',
    person: 'sofia',
    teammate: 'ravi',
  },
  {
    number: 122,
    title: 'Export to QuickBooks',
    domain: 'backend',
    priority: 'medium',
    person: 'kenji',
    teammate: 'tunde',
  },
  {
    number: 123,
    title: 'Two-factor sign-in for the client portal',
    domain: 'security',
    priority: 'high',
    person: 'amara',
    teammate: 'aleks',
  },
  {
    number: 124,
    title: 'Invoice numbers per client',
    domain: 'database',
    priority: 'low',
    person: 'kenji',
    teammate: 'rosa',
  },
  {
    number: 125,
    title: 'A printable statement for each client',
    domain: 'design',
    priority: 'low',
    person: 'ines',
    teammate: 'mei',
  },
  {
    number: 126,
    title: 'Map Ledger accounts to QuickBooks accounts',
    domain: 'backend',
    priority: 'medium',
    person: 'kenji',
    teammate: 'tunde',
  },
].map((spec) => buildTicket({ ...spec, status: 'todo', sprint: LEDGER.backlogId } as Parameters<typeof buildTicket>[0]))
