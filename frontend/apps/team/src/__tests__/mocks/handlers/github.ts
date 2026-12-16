import { http, HttpResponse } from 'msw'

const API_URL = 'http://localhost:8000'

/** GitHub as a connected, idle project sees it: linked, nothing under review. */
export const githubHandlers = [
  http.get(`${API_URL}/api/github/connection/status/`, () =>
    HttpResponse.json({
      is_connected: true,
      reason: 'ok',
      oauth: { connected: true, username: 'octocat', avatar_url: '' },
      app: null,
      repo: null,
    }),
  ),
  // Installed, because that is the state everything downstream of
  // the repo step assumes. The specs that care about the other one
  // say so themselves.
  http.get(`${API_URL}/api/github/installation/`, () =>
    HttpResponse.json({
      installed: true,
      install_url: 'https://github.com/apps/lars-blacksmith-experience/installations/new',
    }),
  ),
  // Every name is free unless a spec says otherwise.
  http.get(`${API_URL}/api/github/repos/availability/`, ({ request }) =>
    HttpResponse.json({
      name: new URL(request.url).searchParams.get('name') ?? '',
      is_available: true,
      suggestion: '',
    }),
  ),
  http.get(`${API_URL}/api/github/projects/:projectId/install-url`, ({ params }) =>
    HttpResponse.json({
      install_url: `https://github.com/apps/blacksmith-test/installations/new?state=${params.projectId}`,
    }),
  ),
  http.get(`${API_URL}/api/github/projects/:projectId/active-reviews`, ({ params }) =>
    HttpResponse.json({ project_id: params.projectId, reviews: [] }),
  ),
]
