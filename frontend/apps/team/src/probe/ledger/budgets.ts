import type { CreditBudget } from '@blacksmith/api'
import { LEDGER } from './ids'
import { PEOPLE, personId } from './people'

const SET_UP = '2026-10-01T09:00:00Z'

/** Ledger's spending caps: the workspace's month, each member's day, the project's month, and one member's month.
 *  All comfortably under, so no page warns about them. */
export const LEDGER_BUDGETS: CreditBudget[] = [
  {
    id: 'b-workspace',
    scope: 'org',
    member_user: null,
    member_email: null,
    project: null,
    project_name: null,
    period_kind: 'month',
    limit: 20_000,
    is_active: true,
    spent: 8_520,
    peak_spent: 8_520,
    created_at: SET_UP,
  },
  {
    id: 'b-members',
    scope: 'all_members',
    member_user: null,
    member_email: null,
    project: null,
    project_name: null,
    period_kind: 'day',
    limit: 400,
    is_active: true,
    spent: 1_140,
    peak_spent: 290,
    created_at: SET_UP,
  },
  {
    id: 'b-project',
    scope: 'project',
    member_user: null,
    member_email: null,
    project: LEDGER.projectId,
    project_name: 'Ledger',
    period_kind: 'month',
    limit: 12_000,
    is_active: true,
    spent: 6_340,
    peak_spent: 6_340,
    created_at: SET_UP,
  },
  {
    id: 'b-daniel',
    scope: 'member',
    member_user: personId('daniel'),
    member_email: PEOPLE.daniel.email,
    project: null,
    project_name: null,
    period_kind: 'month',
    limit: 3_000,
    is_active: true,
    spent: 1_450,
    peak_spent: 1_450,
    created_at: '2026-11-12T09:00:00Z',
  },
]
