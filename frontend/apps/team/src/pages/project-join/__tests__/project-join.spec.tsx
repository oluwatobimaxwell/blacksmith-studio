import { describe, expect, it } from 'vitest'
import { delay, http, HttpResponse } from 'msw'
import { renderRoute, screen } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { PROJECT_ID, WORKSPACE_ID } from '@/__tests__/mocks/fixtures'
import ProjectJoinPage from '../project-join'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const ME = { id: 1, email: 'ada@forge.dev', first_name: 'Ada', last_name: '' }

function joinIn(meDelay = 0) {
  const saved: unknown[] = []
  server.use(
    // A member may not read the workspace's own record, as in the app:
    // its kind comes from their own list of workspaces.
    http.get(`${API}/api/organizations/:org/`, () => HttpResponse.json({ detail: 'Forbidden' }, { status: 403 })),
    http.get(`${API}/api/auth/me/`, async () => {
      await delay(meDelay)
      return HttpResponse.json({
        ...ME,
        workspaces: [],
        apprentice_enrollments: [{ id: WORKSPACE_ID, name: 'Forge', slug: 'forge', kind: 'team' }],
      })
    }),
    http.post(`${API}/api/projects/:id/membership/setup/`, async ({ request }) => {
      saved.push(await request.json())
      return HttpResponse.json({})
    }),
  )
  const view = renderRoute(
    [
      { path: '/:workspaceId/projects/:projectId/join', element: <ProjectJoinPage /> },
      { path: '/:workspaceId/projects/:projectId', element: <div data-testid="project-page" /> },
    ],
    { initialEntries: [`/${WORKSPACE_ID}/projects/${PROJECT_ID}/join`] },
  )
  return { ...view, saved }
}

describe('ProjectJoinPage', () => {
  it("should let a team's member straight in once they say what they do, with no EM", async () => {
    const { user, saved } = joinIn()

    expect(await screen.findByRole('heading', { name: /^join /i })).toBeInTheDocument()
    expect(screen.queryByText('What are you training toward?')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /start with/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /join project/i })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: /pick one/i }))
    await user.click(await screen.findByText('Marketing'))
    await user.click(screen.getByRole('button', { name: /join project/i }))

    expect(await screen.findByTestId('project-page')).toBeInTheDocument()
    expect(saved).toEqual([{ discipline: 'marketing' }])
  })

  it('should never ask for the EM', async () => {
    const asked: string[] = []
    server.use(
      http.get(`${API}/api/ai/agents/by-role/:role/`, ({ params }) => {
        asked.push(String(params.role))
        return HttpResponse.json({ detail: 'Not found' }, { status: 404 })
      }),
    )
    joinIn(300)

    expect(await screen.findByRole('heading', { name: /^join /i })).toBeInTheDocument()
    expect(asked).toEqual([])
  })
})
