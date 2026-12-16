import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen, waitFor } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { buildProject, WORKSPACE_ID } from '@/__tests__/mocks/fixtures'
import { Path } from '@/router/paths'
import SetupPage from '../setup'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const REPO = {
  id: '4242',
  name: 'team-task-tracker',
  full_name: 'octocat/team-task-tracker',
  visibility: 'private',
  language: '',
  pushed_at: '2026-05-13T00:00:00Z',
}

function renderSetup() {
  return renderRoute([{ path: Path.Setup, element: <SetupPage /> }], { initialEntries: [`/${WORKSPACE_ID}/setup`] })
}

/** GitHub connected with one repository, and the creates the page sends. */
function serve() {
  const created: Record<string, unknown>[] = []
  server.use(
    http.get(`${API}/api/github/connection/`, () =>
      HttpResponse.json({ github_username: 'octocat', github_avatar_url: '', connected_at: '2026-05-13T00:00:00Z' }),
    ),
    http.get(`${API}/api/github/orgs/`, () => HttpResponse.json([])),
    http.get(`${API}/api/github/repos/`, () => HttpResponse.json([REPO])),
    http.post(`${API}/api/projects/`, async ({ request }) => {
      created.push((await request.json()) as Record<string, unknown>)
      return HttpResponse.json({ id: 'p-2', name: 'Team task tracker' }, { status: 201 })
    }),
  )
  return { created }
}

describe('SetupPage · the team app', () => {
  it('should make a team project from a picked repository, named after it, leaving its archetype and focus to the server', async () => {
    const { created } = serve()
    const { user } = renderSetup()

    await user.click(await screen.findByText('Choose a repository'))
    await user.click(await screen.findByRole('button', { name: 'octocat/team-task-tracker' }))
    expect(await screen.findByDisplayValue('Team task tracker')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /create project/i }))

    await waitFor(() => expect(created).toHaveLength(1))
    expect(created[0]).toMatchObject({ name: 'Team task tracker', repo_full_name: 'octocat/team-task-tracker' })
    expect(created[0]).not.toHaveProperty('archetype')
    expect(created[0]).not.toHaveProperty('specialization')
  })

  it('should not load the repositories until the list is opened', async () => {
    let listed = 0
    serve()
    server.use(
      http.get(`${API}/api/github/repos/`, () => {
        listed += 1
        return HttpResponse.json([REPO])
      }),
    )
    const { user } = renderSetup()

    await user.click(await screen.findByRole('tab', { name: 'New repository' }))
    expect(await screen.findByRole('button', { name: /create repository/i })).toBeInTheDocument()
    expect(listed).toBe(0)
  })

  it('should not offer to build one of our products', async () => {
    serve()
    renderSetup()

    expect(await screen.findByRole('tab', { name: 'Existing repository' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'New repository' })).toBeInTheDocument()
    expect(screen.queryByText(/our products/i)).not.toBeInTheDocument()
  })

  it('should ask for a new repository before the project when making a new one', async () => {
    serve()
    const { user } = renderSetup()

    await user.click(await screen.findByRole('tab', { name: 'New repository' }))

    expect(await screen.findByRole('button', { name: /create repository/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /create project/i })).not.toBeInTheDocument()
  })

  it('should open the project from setup, finishing its setup first', async () => {
    const finished: string[] = []
    serve()
    server.use(
      http.get(`${API}/api/projects/p-9/`, () =>
        HttpResponse.json(buildProject({ id: 'p-9', name: 'Harbour', setup_status: 'incomplete' })),
      ),
      http.post(`${API}/api/projects/p-9/membership/setup/`, () => {
        finished.push('p-9')
        return HttpResponse.json(buildProject({ id: 'p-9', name: 'Harbour' }))
      }),
    )
    const { user } = renderRoute(
      [
        { path: Path.ProjectSetup, element: <SetupPage /> },
        { path: Path.Project, element: <p>The project</p> },
      ],
      { initialEntries: [`/${WORKSPACE_ID}/projects/p-9/setup`] },
    )

    await user.click(await screen.findByRole('button', { name: /open/i }))

    expect(await screen.findByText('The project')).toBeInTheDocument()
    expect(finished).toEqual(['p-9'])
    expect(screen.queryByText(/meet your em/i)).not.toBeInTheDocument()
  })

  it('should only open a project the server already set up', async () => {
    const finished: string[] = []
    serve()
    server.use(
      http.get(`${API}/api/projects/p-8/`, () =>
        HttpResponse.json(buildProject({ id: 'p-8', name: 'Harbour', setup_status: 'complete' })),
      ),
      http.post(`${API}/api/projects/p-8/membership/setup/`, () => {
        finished.push('p-8')
        return HttpResponse.json(buildProject({ id: 'p-8' }))
      }),
    )
    const { user } = renderRoute(
      [
        { path: Path.ProjectSetup, element: <SetupPage /> },
        { path: Path.Project, element: <p>The project</p> },
      ],
      { initialEntries: [`/${WORKSPACE_ID}/projects/p-8/setup`] },
    )

    await waitFor(() => expect(screen.getByRole('heading', { name: /harbour/i })).toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: /open/i }))

    expect(await screen.findByText('The project')).toBeInTheDocument()
    expect(finished).toEqual([])
  })
})
