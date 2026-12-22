import { http, HttpResponse } from 'msw'
import { FrameEnum, type NotificationCounts, type Subscription, type TestEnvironment } from '@blacksmith/api'
import { LEDGER_BUDGETS } from '../ledger/budgets'
import { LEDGER } from '../ledger/ids'
import { LEDGER_WORK_PROJECTS } from '../ledger/work-projects'
import { onePage } from './page'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

const COUNTS: NotificationCounts = {
  has_active_sprint: true,
  active_sprints: 1,
  upcoming_sprints: 1,
  upcoming_meetings: 0,
  unread_channels: 0,
  unread_docs: 0,
  pending_signal_reviews: 0,
  unread_dms: 0,
  open_notes: 0,
}

const SUBSCRIPTION = {
  id: 'sub-ledger',
  plan_slug: 'team',
  plan_name: 'Team',
  status: 'active',
  current_period_start: '2026-11-15T00:00:00Z',
  current_period_end: '2026-12-15T00:00:00Z',
  cancel_at_period_end: false,
  trial_end: null,
  past_due: false,
  expired: false,
  write_block: '',
  has_provider_subscription: true,
  grandfathered_until: null,
  provider: 'stripe',
  billing_mode: 'credit',
  workspace_kind: 'team',
  extra_seats: 0,
  paid_extra_seats: 0,
  billing_interval: 'month',
  cancels_now: false,
  pays_seats_now: false,
  seats_taken: 5,
  seats_included: 10,
} as Subscription

const GRANTED = { state: true, reason: '' }
const CAPABILITIES = [
  'billing',
  'managers',
  'members',
  'org_danger',
  'org_settings',
  'team_projects',
  'conversation',
  'project',
  'apps',
].reduce((all, area) => ({ ...all, [`can_manage_${area}`]: GRANTED }), {
  can_view_project: GRANTED,
  can_add_projects: GRANTED,
})

const ORGANIZATION = {
  id: LEDGER.workspaceId,
  name: 'Ledger',
  slug: 'ledger',
  kind: 'team',
  billing_email: 'amara@ledger.dev',
  timezone: 'Europe/London',
  interview_required: false,
  archived_at: null,
  created_at: '2026-08-14T09:00:00Z',
  updated_at: '2026-11-20T09:00:00Z',
}

/** What every page of the app asks for around the page itself: the workspace's projects, counts and billing. */
export const ledgerShellHandlers = [
  // Amara owns the workspace: she may do everything in it.
  http.get(api('/api/organizations/:orgId/capabilities/'), () => HttpResponse.json({ capabilities: CAPABILITIES })),
  http.get(api('/api/organizations/'), () => HttpResponse.json([ORGANIZATION])),
  http.get(api('/api/organizations/:orgId/projects/'), () => HttpResponse.json(onePage([]))),
  http.get(api('/api/projects/:projectId/test-environment/'), () =>
    HttpResponse.json({ url: '', frame: FrameEnum.UNKNOWN } satisfies TestEnvironment),
  ),
  http.get(api('/api/organizations/:orgId/'), () => HttpResponse.json(ORGANIZATION)),
  // Its credit, budgets and members as the workspace alerts read them: plenty left, everyone working.
  http.get(api('/api/billing/academy/:orgId/budgets/'), () => HttpResponse.json(LEDGER_BUDGETS)),
  http.get(api('/api/billing/academy/:orgId/credits/'), () =>
    HttpResponse.json({
      included_month: 20_000,
      included_remaining_month: 11_480,
      purchased_balance: 5_000,
      available: 16_480,
      low_balance_threshold: 2_000,
    }),
  ),
  http.get(api('/api/billing/academy/:orgId/usage-history/'), ({ request }) => {
    const query = new URL(request.url).searchParams
    return HttpResponse.json({
      date_from: query.get('date_from') ?? '2026-11-02',
      date_to: query.get('date_to') ?? '2026-12-02',
      granularity: 'day',
      totals: { credits: 8_520, events: 1_204 },
      series: [],
      by_kind: [],
      by_member: [],
      events: [],
      has_more: false,
    })
  }),
  http.get(api('/api/organizations/:orgId/member-summary/'), () =>
    HttpResponse.json({
      days: 7,
      members: 5,
      working: 5,
      previously_working: 4,
      attention: 0,
      invited: 0,
      never_started: 0,
      quiet: 0,
      calls: 0,
      credits: 2_140,
      previous_calls: 0,
      previous_credits: 1_880,
    }),
  ),
  http.get(api('/api/notifications/counts/'), () => HttpResponse.json(COUNTS)),
  http.get(api('/api/notifications/receipts/unread-count/'), () => HttpResponse.json({ count: 0 })),
  http.get(api('/api/billing/pricing/'), () => HttpResponse.json({ plans: [], compare_sections: [], providers: [] })),
  http.get(api('/api/billing/academy/:orgId/subscription/'), () => HttpResponse.json(SUBSCRIPTION)),
  http.get(api('/api/organizations/:orgId/work-projects/'), () => HttpResponse.json(onePage(LEDGER_WORK_PROJECTS))),
  http.get(api('/api/organizations/:orgId/work-overview/'), () =>
    HttpResponse.json({ projects: LEDGER_WORK_PROJECTS }),
  ),
  http.get(api('/api/studio-settings/:orgId/'), () => HttpResponse.json({ working_style: 'build' })),
]
