import { http, HttpResponse } from 'msw'
import { LEDGER } from '../ledger/ids'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

const REPOS = [
  {
    id: '1',
    name: 'ledger-app',
    full_name: 'ledger/ledger-app',
    visibility: 'private',
    language: 'TypeScript',
    pushed_at: '2026-12-02T08:00:00Z',
    description: 'The Ledger web app.',
  },
  {
    id: '2',
    name: 'ledger-api',
    full_name: 'ledger/ledger-api',
    visibility: 'private',
    language: 'Python',
    pushed_at: '2026-11-08T08:00:00Z',
    description: 'The Ledger API.',
  },
  {
    id: '3',
    name: 'design-tokens',
    full_name: 'ledger/design-tokens',
    visibility: 'public',
    language: null,
    pushed_at: '2026-10-01T08:00:00Z',
    description: null,
  },
  {
    id: '4',
    name: 'ledger-mobile',
    full_name: 'ledger/ledger-mobile',
    visibility: 'private',
    language: 'Kotlin',
    pushed_at: '2026-12-07T08:00:00Z',
    description: null,
    linked_project_name: 'Ledger mobile',
  },
]

/** Amara's GitHub, connected, with Ledger's repositories, as a new project's setup reads it. */
export const ledgerGithubHandlers = [
  http.get(api('/api/github/connection/'), () =>
    HttpResponse.json({ github_username: 'amara-ledger', github_avatar_url: '', connected_at: '2026-05-13T00:00:00Z' }),
  ),
  http.get(api('/api/github/orgs/'), () => HttpResponse.json([])),
  http.get(api('/api/github/repos/'), () => HttpResponse.json(REPOS)),
]
