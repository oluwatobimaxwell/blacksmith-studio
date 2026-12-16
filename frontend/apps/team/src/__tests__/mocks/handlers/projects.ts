import { http, HttpResponse } from 'msw'
import { getMockState, patchMockState } from '../state'
import { buildCodebaseAccess } from '../fixtures'

/** The disciplines the server offers, a few engineering and the rest. */
export const PROJECT_DISCIPLINES = [
  { key: 'frontend', focus: 'frontend', description: '', label: 'Frontend', writes_code: true },
  { key: 'backend', focus: 'backend', description: '', label: 'Backend', writes_code: true },
  { key: 'fullstack', focus: 'fullstack', description: '', label: 'Full-stack', writes_code: true },
  { key: 'marketing', focus: '', description: '', label: 'Marketing', writes_code: false },
  { key: 'sales', focus: '', description: '', label: 'Sales', writes_code: false },
]

const API_URL = 'http://localhost:8000'

export const projectHandlers = [
  http.get(`${API_URL}/api/projects/:id/disciplines/`, () => HttpResponse.json(PROJECT_DISCIPLINES)),

  http.get(`${API_URL}/api/projects/documents/:documentId/threads/`, () => HttpResponse.json([])),

  http.get(`${API_URL}/api/projects/:id/dashboard/`, ({ request }) => {
    patchMockState({
      lastDashboardQuery: Object.fromEntries(new URL(request.url).searchParams),
    })
    return HttpResponse.json(getMockState().dashboard)
  }),

  http.get(`${API_URL}/api/deployments/:projectId/environments/`, () => HttpResponse.json([])),
  http.get(`${API_URL}/api/deployments/:projectId/targets/`, () => HttpResponse.json(getMockState().environments)),

  http.get(`${API_URL}/api/projects/:id/progress/`, () => HttpResponse.json(getMockState().progress)),

  http.get(`${API_URL}/api/projects/:id/`, ({ params }) => {
    const { project } = getMockState()
    if (params.id !== project.id) {
      return HttpResponse.json({ detail: 'Not found.' }, { status: 404 })
    }
    return HttpResponse.json(project)
  }),

  http.get(`${API_URL}/api/projects/`, () => {
    const { project } = getMockState()
    return HttpResponse.json({
      count: 1,
      next: null,
      previous: null,
      results: [project],
    })
  }),

  http.get(`${API_URL}/api/projects/:id/members/candidates/`, () => {
    return HttpResponse.json([{ user_id: 7, name: 'casey', email: 'casey@team.dev' }])
  }),

  http.get(`${API_URL}/api/projects/:id/members/`, () => {
    return HttpResponse.json([
      {
        id: 'membership-owner-1',
        user: { id: 1, name: 'tobi', initials: 'T', avatar_url: null },
        email: 'tobi@team.dev',
        archetype: 'startup-senior',
        specialization: 'fullstack',
        discipline: 'fullstack',
        discipline_label: 'Full-stack',
        onboarding_completed_at: '2026-05-13T00:00:00Z',
        is_owner: true,
        created_at: '2026-05-13T00:00:00Z',
      },
      {
        id: 'membership-member-2',
        user: { id: 5, name: 'ada', initials: 'A', avatar_url: null },
        email: 'ada@team.dev',
        archetype: 'craft-senior',
        specialization: 'backend',
        discipline: 'backend',
        discipline_label: 'Backend',
        onboarding_completed_at: null,
        is_owner: false,
        created_at: '2026-06-01T00:00:00Z',
      },
    ])
  }),

  http.post(`${API_URL}/api/projects/:id/members/`, async ({ request }) => {
    const body = (await request.json()) as { user_id: number }
    return HttpResponse.json(
      {
        id: 'membership-new-3',
        user: { id: body.user_id, name: 'casey', initials: 'C', avatar_url: null },
        email: 'casey@team.dev',
        archetype: '',
        specialization: '',
        onboarding_completed_at: null,
        is_owner: false,
        created_at: '2026-07-04T00:00:00Z',
      },
      { status: 201 },
    )
  }),

  http.delete(`${API_URL}/api/projects/:id/members/:membershipId/`, () => new HttpResponse(null, { status: 204 })),

  http.patch(`${API_URL}/api/projects/:id/members/:membershipId/`, async ({ request, params }) => {
    const { discipline } = (await request.json()) as { discipline: string }
    const found = PROJECT_DISCIPLINES.find((d) => d.key === discipline)
    return HttpResponse.json({ id: params.membershipId, discipline, discipline_label: found?.label ?? '' })
  }),

  http.post(`${API_URL}/api/projects/:id/membership/setup/`, async ({ request }) => {
    const body = (await request.json()) as {
      archetype: string
      specialization: string
    }
    const { project } = getMockState()
    const updated = {
      ...project,
      my_membership: {
        id: 'membership-uuid-1',
        archetype: body.archetype,
        specialization: body.specialization,
        onboarding_completed_at: null,
        is_owner: false,
      },
    } as unknown as typeof project
    patchMockState({ project: updated })
    return HttpResponse.json(updated)
  }),

  http.patch(`${API_URL}/api/projects/:id/`, async ({ request }) => {
    const { project } = getMockState()
    const body = (await request.json()) as Record<string, unknown>
    const updated = { ...project, ...body } as typeof project
    patchMockState({ project: updated })
    return HttpResponse.json(updated)
  }),

  http.post(`${API_URL}/api/projects/:id/detect-installation/`, () => {
    // Mirrors the real view: it reports what it found and never
    // fails the request when nothing is installed.
    const { project } = getMockState()
    return HttpResponse.json(project)
  }),

  http.get(`${API_URL}/api/projects/:id/codebase-access/`, () => {
    const { codebaseAccess } = getMockState()
    return HttpResponse.json(codebaseAccess)
  }),

  http.post(`${API_URL}/api/projects/:id/codebase-access/rebuild/`, () => {
    // Rebuild flips the snapshot to PENDING immediately (mirrors the
    // real service). Tests that need to assert this transition can
    // read `codebaseAccess.snapshot_state` after awaiting the click.
    const pending = buildCodebaseAccess({ snapshot_state: 'pending' })
    patchMockState({ codebaseAccess: pending })
    return HttpResponse.json(pending, { status: 202 })
  }),
]
