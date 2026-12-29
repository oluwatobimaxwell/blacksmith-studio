import { beforeEach, describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { useParams } from 'react-router-dom'
import { renderRoute, screen } from '@blacksmith/test-utils'
import { TEAM_KIND, WorkspaceAppProvider, type WorkspaceApp } from '@blacksmith/common/workspace-app'
import { server } from '@/__tests__/mocks/server'
import { Path } from '@/router/paths'
import { WorkspaceRootRedirect } from '../workspace-root-redirect'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function OverviewOf() {
  return <p>Overview of {useParams().workspaceId}</p>
}

beforeEach(() => window.localStorage.clear())

const EVERY_KIND: WorkspaceApp = {
  kinds: ['personal', 'team', 'school', 'hiring'],
  setupKinds: [TEAM_KIND],
  otherAppUrl: '',
}

function landAs(me: object, app: WorkspaceApp = EVERY_KIND) {
  server.use(
    http.get(`${API}/api/auth/me/`, () =>
      HttpResponse.json({ id: 1, email: 'ada@forge.dev', first_name: 'Ada', last_name: '', ...me }),
    ),
  )
  return renderRoute(
    [
      {
        path: '/',
        element: (
          <WorkspaceAppProvider app={app}>
            <WorkspaceRootRedirect />
          </WorkspaceAppProvider>
        ),
      },
      { path: Path.Overview, element: <OverviewOf /> },
      { path: Path.WorkspaceSetup, element: <p>Set up a team</p> },
    ],
    { initialEntries: ['/'] },
  )
}

describe('WorkspaceRootRedirect', () => {
  it('should open a workspace on its overview, whoever they are there', async () => {
    landAs({
      workspaces: [{ id: 'w1', name: 'Forge', kind: 'school', role: 'instructor' }],
      apprentice_enrollments: [],
    })

    expect(await screen.findByText('Overview of w1')).toBeInTheDocument()
  })

  it('should resume the workspace they were last in', async () => {
    window.localStorage.setItem('last-workspace:1', JSON.stringify('w2'))
    landAs({
      workspaces: [{ id: 'w1', name: 'Mine', kind: 'personal', role: 'owner' }],
      apprentice_enrollments: [{ id: 'w2', name: 'Forge', kind: 'team' }],
    })

    expect(await screen.findByText('Overview of w2')).toBeInTheDocument()
  })

  it('should fall back to their default once the last one is out of reach', async () => {
    window.localStorage.setItem('last-workspace:1', JSON.stringify('gone'))
    landAs({ workspaces: [{ id: 'w1', name: 'Mine', kind: 'personal', role: 'owner' }], apprentice_enrollments: [] })

    expect(await screen.findByText('Overview of w1')).toBeInTheDocument()
  })

  it('should never open a workspace of the other app', async () => {
    window.localStorage.setItem('last-workspace:1', JSON.stringify('hire1'))
    landAs(
      {
        workspaces: [{ id: 'hire1', name: 'Acme hiring', kind: 'hiring', role: 'owner' }],
        apprentice_enrollments: [{ id: 'team1', name: 'Forge', kind: 'team' }],
      },
      { kinds: ['team'], setupKinds: [TEAM_KIND], otherAppUrl: 'https://app.example.dev' },
    )

    expect(await screen.findByText('Overview of team1')).toBeInTheDocument()
  })

  it('should set up a team for someone with no workspace of this app', async () => {
    landAs(
      { workspaces: [{ id: 'hire1', name: 'Acme hiring', kind: 'hiring', role: 'owner' }], apprentice_enrollments: [] },
      { kinds: ['team'], setupKinds: [TEAM_KIND], otherAppUrl: 'https://app.example.dev' },
    )

    expect(await screen.findByText('Set up a team')).toBeInTheDocument()
  })
})
