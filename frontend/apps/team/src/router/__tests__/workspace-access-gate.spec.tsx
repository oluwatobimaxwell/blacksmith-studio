import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen, waitFor } from '@blacksmith/test-utils'
import { TEAM_KIND, WorkspaceAppProvider } from '@blacksmith/common/workspace-app'
import { server } from '@/__tests__/mocks/server'
import { WorkspaceAccessGate } from '../workspace-access-gate'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const TEAM_APP = { kinds: ['team'] as const, setupKinds: [TEAM_KIND], otherAppUrl: 'https://app.example.dev' }

const realLocation = window.location
beforeEach(() => window.localStorage.clear())
afterEach(() => Object.defineProperty(window, 'location', { value: realLocation, configurable: true }))

function openAsTeamApp(path: string) {
  server.use(
    http.get(`${API}/api/auth/me/`, () =>
      HttpResponse.json({
        id: 1,
        email: 'ada@forge.dev',
        workspaces: [{ id: 'team1', name: 'Forge', kind: 'team', role: 'owner' }],
        apprentice_enrollments: [{ id: 'hire1', name: 'Acme hiring', kind: 'hiring' }],
      }),
    ),
  )
  const replace = vi.fn()
  Object.defineProperty(window, 'location', { value: { ...realLocation, replace }, configurable: true })
  const gate = (
    <WorkspaceAppProvider app={TEAM_APP}>
      <WorkspaceAccessGate />
    </WorkspaceAppProvider>
  )
  renderRoute(
    [
      { path: '/:workspaceId', element: gate, children: [{ index: true, element: <p>Inside</p> }] },
      {
        path: '/:workspaceId/projects/:projectId',
        element: gate,
        children: [{ index: true, element: <p>Project</p> }],
      },
    ],
    { initialEntries: [path] },
  )
  return replace
}

describe('WorkspaceAccessGate', () => {
  it('should remember a workspace they can reach, to resume there next time', async () => {
    server.use(
      http.get(`${API}/api/auth/me/`, () =>
        HttpResponse.json({
          id: 1,
          email: 'ada@forge.dev',
          workspaces: [{ id: 'w1', name: 'Mine', kind: 'personal', role: 'owner' }],
          apprentice_enrollments: [{ id: 'w2', name: 'Forge', kind: 'team' }],
        }),
      ),
    )
    renderRoute(
      [
        {
          path: '/:workspaceId',
          element: <WorkspaceAccessGate />,
          children: [{ index: true, element: <p>Inside</p> }],
        },
      ],
      { initialEntries: ['/w2'] },
    )

    expect(await screen.findByText('Inside')).toBeInTheDocument()
    await waitFor(() => expect(window.localStorage.getItem('last-workspace:1')).toBe(JSON.stringify('w2')))
  })

  it('should open a workspace of this app', async () => {
    const replace = openAsTeamApp('/team1')

    expect(await screen.findByText('Inside')).toBeInTheDocument()
    expect(replace).not.toHaveBeenCalled()
  })

  it('should send a page of the other app straight to the same page there', async () => {
    const replace = openAsTeamApp('/hire1/projects/p1?tab=docs')

    await waitFor(() => expect(replace).toHaveBeenCalledWith('https://app.example.dev/hire1/projects/p1?tab=docs'))
    expect(screen.queryByText('Project')).not.toBeInTheDocument()
  })

  it('should send a workspace of the other app to its home there', async () => {
    const replace = openAsTeamApp('/hire1')

    await waitFor(() => expect(replace).toHaveBeenCalledWith('https://app.example.dev/hire1'))
  })
})
