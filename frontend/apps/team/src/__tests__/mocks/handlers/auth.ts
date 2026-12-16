import { http, HttpResponse } from 'msw'

const API_URL = 'http://localhost:8000'

/** The caller's personal workspace id. Kept distinct from `ORG_ID`
 *  (the team org) so `usePersonalWorkspaceId` can tell them apart and
 *  the Organisation page resolves the team org rather than the personal
 *  one. */
export const PERSONAL_WORKSPACE_ID = 'personal-workspace-1'

export const authHandlers = [
  http.get(`${API_URL}/api/auth/me/`, () => {
    return HttpResponse.json({
      id: 1,
      email: 'me@team.dev',
      first_name: 'Tobi',
      last_name: 'Sholanke',
      date_joined: '2026-01-01T00:00:00Z',
      workspaces: [{ id: PERSONAL_WORKSPACE_ID, kind: 'personal' }],

      apprentice_enrollments: [],
    })
  }),
]
