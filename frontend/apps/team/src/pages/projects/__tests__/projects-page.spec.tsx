import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import ProjectsPage from '../projects'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const WORKSPACE = 'ws-1'
const NO_PRS = { approved: 0, changes: 0, review: 0, draft: 0 }

function row(overrides: Record<string, unknown>) {
  return {
    status: 'active',
    setup_complete: true,
    is_member: true,
    last_activity: null,
    sprint: null,
    environments: [],
    pull_requests: NO_PRS,
    ...overrides,
  }
}

/** Answers the list for whichever status is asked for, and keeps what was asked. */
function mockProjects(byStatus: Record<string, unknown[]>) {
  const asked: URL[] = []
  server.use(
    http.get(`${API}/api/organizations/:orgId/work-projects/`, ({ request }) => {
      const url = new URL(request.url)
      asked.push(url)
      const results = url.searchParams.get('search') ? [] : (byStatus[url.searchParams.get('status') ?? 'active'] ?? [])
      return HttpResponse.json({ count: results.length, total_pages: 1, page: 1, page_size: 20, results })
    }),
  )
  return asked
}

function render() {
  return renderRoute([{ path: '/:workspaceId/projects', element: <ProjectsPage /> }], {
    initialEntries: [`/${WORKSPACE}/projects`],
  })
}

describe('the Projects page', () => {
  it('should list each project with its sprint, opening one the reader is on into itself and another over the list', async () => {
    mockProjects({
      active: [
        row({
          id: 'p1',
          name: 'Payments',
          sprint: {
            id: 's1',
            name: 'Sprint 3',
            number: 3,
            end_date: null,
            health: 'on_track',
            tasks_done: 7,
            tasks_total: 12,
          },
        }),
        row({ id: 'p2', name: 'Atlas', is_member: false }),
        row({ id: 'p3', name: 'Mobile app', setup_complete: false }),
      ],
    })
    render()

    expect(await screen.findByRole('link', { name: /^Payments/ })).toHaveAttribute('href', `/${WORKSPACE}/projects/p1`)
    expect(screen.getByText('7 of 12 tasks')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Atlas/ })).toHaveAttribute('href', `/${WORKSPACE}/projects/roster/p2`)
    expect(screen.getByText('Finish setup')).toBeInTheDocument()
  })

  it('should ask for the archived projects when that tab is picked', async () => {
    const asked = mockProjects({
      active: [row({ id: 'p1', name: 'Payments' })],
      archived: [row({ id: 'p9', name: 'Old site', status: 'archived' })],
    })
    const { user } = render()

    await screen.findByText('Payments')
    await user.click(screen.getByRole('tab', { name: 'Archived' }))

    expect(await screen.findByText('Old site')).toBeInTheDocument()
    expect(asked.at(-1)?.searchParams.get('status')).toBe('archived')
  })

  it('should be its empty state alone when the workspace has no projects', async () => {
    mockProjects({ active: [] })
    render()

    expect(await screen.findByText('No projects yet')).toBeInTheDocument()
    expect(screen.queryByPlaceholderText('Search projects')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Projects' })).not.toBeInTheDocument()
  })

  it('should say when nothing matches the search', async () => {
    mockProjects({ active: [row({ id: 'p1', name: 'Payments' })] })
    const { user } = render()

    await user.type(await screen.findByPlaceholderText('Search projects'), 'zzz')

    expect(await screen.findByText('No projects match')).toBeInTheDocument()
  })
})
