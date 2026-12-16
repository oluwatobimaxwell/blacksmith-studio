import { http, HttpResponse } from 'msw'

const API_URL = 'http://localhost:8000'

export const ORG_ID = 'org-uuid-1'

const DENIED = { state: false, reason: 'Not a manager of this organisation.' }

/** A plain member's view: every managerial capability denied. */
const CAPABILITIES = {
  can_manage_billing: DENIED,
  can_manage_managers: DENIED,
  can_manage_members: DENIED,
  can_manage_org_danger: DENIED,
  can_manage_org_settings: DENIED,
  can_manage_team_projects: DENIED,
  can_manage_conversation: DENIED,
  can_manage_project: DENIED,
  can_view_project: { state: true, reason: '' },
}

const discipline = (key: string, label: string, overrides: Record<string, unknown> = {}) => ({
  key,
  label,
  description: '',
  focus: '',
  writes_code: false,
  is_custom: false,
  is_hidden: false,
  is_fallback: false,
  holders: 0,
  ...overrides,
})

/** A workspace's disciplines: two on the code, one not, and the one people fall back to. */
export const DISCIPLINES = [
  discipline('backend', 'Backend', { focus: 'backend', writes_code: true }),
  discipline('frontend', 'Frontend', { focus: 'frontend', writes_code: true }),
  discipline('design', 'Design'),
  discipline('other', 'Other', { is_fallback: true }),
]

export const organizationHandlers = [
  http.get(`${API_URL}/api/organizations/:orgId/disciplines/`, () => HttpResponse.json(DISCIPLINES)),
  http.get(`${API_URL}/api/organizations/:orgId/capabilities/`, () =>
    HttpResponse.json({ capabilities: CAPABILITIES }),
  ),
  http.get(`${API_URL}/api/organizations/:orgId/work-overview/`, () => HttpResponse.json({ projects: [] })),
  http.get(`${API_URL}/api/organizations/:orgId/`, ({ params }) =>
    HttpResponse.json({
      id: params.orgId,
      name: 'Forge Collective',
      slug: 'forge-collective',
      billing_email: 'billing@forge.dev',
      timezone: 'UTC',
      interview_required: false,
      archived_at: null,
      created_at: '2026-06-01T00:00:00Z',
      updated_at: '2026-06-01T00:00:00Z',
    }),
  ),
  http.get(`${API_URL}/api/organizations/`, () => {
    return HttpResponse.json([
      {
        id: ORG_ID,
        name: 'Forge Collective',
        slug: 'forge-collective',
        kind: 'team',
        billing_email: 'billing@forge.dev',
        created_at: '2026-06-01T00:00:00Z',
      },
    ])
  }),

  http.get(`${API_URL}/api/organizations/:orgId/enrollments/`, () => {
    return HttpResponse.json([
      {
        id: 'enrollment-1',
        organization: ORG_ID,
        user: 5,
        user_email: 'ada@team.dev',
        invited_email: 'ada@team.dev',
        status: 'active',
        invited_at: '2026-06-01T00:00:00Z',
        accepted_at: '2026-06-02T00:00:00Z',
        invite_expires_at: null,
        created_at: '2026-06-01T00:00:00Z',
      },
      {
        id: 'enrollment-2',
        organization: ORG_ID,
        user: null,
        user_email: null,
        invited_email: 'newbie@team.dev',
        status: 'invited',
        invited_at: '2026-07-01T00:00:00Z',
        accepted_at: null,
        invite_expires_at: '2026-07-15T00:00:00Z',
        created_at: '2026-07-01T00:00:00Z',
      },
    ])
  }),

  http.post(`${API_URL}/api/organizations/:orgId/enrollments/invite/`, async ({ request }) => {
    const body = (await request.json()) as { email: string }
    return HttpResponse.json(
      {
        id: 'enrollment-3',
        organization: ORG_ID,
        user: null,
        user_email: null,
        invited_email: body.email,
        status: 'invited',
        invited_at: '2026-07-04T00:00:00Z',
        accepted_at: null,
        invite_expires_at: '2026-07-18T00:00:00Z',
        created_at: '2026-07-04T00:00:00Z',
      },
      { status: 201 },
    )
  }),

  http.delete(
    `${API_URL}/api/organizations/:orgId/enrollments/:enrollmentId/`,
    () => new HttpResponse(null, { status: 204 }),
  ),
]
