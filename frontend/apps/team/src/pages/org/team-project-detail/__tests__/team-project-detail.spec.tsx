/**
 * A project opens over the list, not instead of it.
 *
 * Same shape as a member: the route is the one a link already
 * pointed at, the list stays mounted behind, and the panels that
 * were a segmented control inside the view are the rail — a modal
 * that already has somewhere to put them does not need tabs too.
 */
import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen, within } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { OrgProvider } from '../../components/org-context'
import ProjectsPage from '@/pages/projects/projects'
import { TeamProjectDetailPage } from '..'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const WORKSPACE = 'ws-1'
const PROJECT = 'proj-1'

function mockProject() {
  server.use(
    http.get(`${API}/api/organizations/:orgId/work-projects/`, () =>
      HttpResponse.json({
        count: 1,
        total_pages: 1,
        page: 1,
        page_size: 20,
        results: [
          {
            id: PROJECT,
            name: 'Ledger',
            status: 'active',
            setup_complete: true,
            is_member: false,
            last_activity: null,
            sprint: null,
            environments: [],
            pull_requests: { approved: 0, changes: 0, review: 0, draft: 0 },
          },
        ],
      }),
    ),
    http.get(`${API}/api/organizations/:orgId/projects/summary/`, () =>
      HttpResponse.json({ days: 7, total: 1, moving: 1, solo: 1 }),
    ),
    http.get(`${API}/api/organizations/:orgId/projects/`, () =>
      HttpResponse.json({
        count: 1,
        total_pages: 1,
        page: 1,
        page_size: 20,
        results: [
          {
            id: PROJECT,
            name: 'Ledger',
            description: 'The books',
            developer_count: 2,
            level: 2,
            status: 'active',
            updated_at: new Date().toISOString(),
            repo_full_name: 'team/ledger',
          },
        ],
      }),
    ),
    http.get(`${API}/api/organizations/:orgId/projects/:projectId/`, () =>
      HttpResponse.json({
        id: PROJECT,
        name: 'Ledger',
        description: 'The books',
        developer_count: 2,
        level: 2,
        status: 'active',
        updated_at: new Date().toISOString(),
        repo_full_name: 'team/ledger',
      }),
    ),
    http.get(`${API}/api/organizations/:orgId/projects/:projectId/members/`, () => HttpResponse.json([])),
    http.get(`${API}/api/organizations/:orgId/projects/:projectId/daily-summaries/`, () =>
      HttpResponse.json({ count: 0, next: null, previous: null, results: [] }),
    ),
    http.get(`${API}/api/organizations/:orgId/projects/:projectId/sprints/:sprintId/`, () =>
      HttpResponse.json({
        id: 's2',
        number: 2,
        name: 'Checkout rewrite',
        code: 'CHK',
        goal: 'Ship the payment step',
        status: 'active',
        start_date: '2026-09-15',
        end_date: '2026-09-29',
        completed_at: null,
        started_at: '2026-09-15T00:00:00Z',
        tasks: 14,
        tasks_done: 9,
        tasks_open: 5,
        brief: '## What we are building\n\nThe new payment step.',
        brief_set_at: '2026-09-14T00:00:00Z',
      }),
    ),
    http.get(`${API}/api/organizations/:orgId/projects/:projectId/sprints/`, () =>
      HttpResponse.json({
        count: 2,
        total_pages: 1,
        page: 1,
        page_size: 10,
        results: [
          {
            id: 's2',
            number: 2,
            name: 'Checkout rewrite',
            code: 'CHK',
            goal: 'Ship the payment step',
            status: 'active',
            start_date: '2026-09-15',
            end_date: '2026-09-29',
            completed_at: null,
            tasks: 14,
            tasks_done: 9,
            tasks_open: 5,
          },
          {
            id: 's1',
            number: 1,
            name: 'Groundwork',
            code: 'GRD',
            goal: '',
            status: 'completed',
            start_date: '2026-08-01',
            end_date: '2026-08-15',
            completed_at: '2026-08-15T00:00:00Z',
            tasks: 10,
            tasks_done: 10,
            tasks_open: 0,
          },
        ],
      }),
    ),
    http.get(`${API}/api/organizations/:orgId/projects/:projectId/overview/`, () =>
      HttpResponse.json({
        days: 7,
        team: {
          days: 7,
          developers: 2,
          average_level: 2,
          lowest_level: 1,
          highest_level: 3,
          bands: [1, 2, 3, 4, 5].map((level) => ({
            level,
            developers: level === 2 ? 2 : 0,
          })),
          updates: 3,
          level_moves: 1,
          last_update_at: '2026-09-19T00:00:00Z',
        },
        tasks: {
          days: 7,
          total: 3,
          open: 2,
          done: 1,
          completed: 1,
          unassigned_open: 1,
          by_status: [{ status: 'todo', label: 'To do', tasks: 2 }],
        },
        sprints: { total: 1, by_status: [], current: null },
      }),
    ),
  )
}

function render(path: string, from?: string) {
  const entries = from ? [from, { pathname: path, state: { backgroundLocation: { pathname: from } } }] : [path]

  return renderRoute(
    [
      { path: '/:workspaceId', element: <div>Dashboard</div> },
      {
        path: '/:workspaceId/projects',
        element: (
          <OrgProvider
            value={{
              workspaceId: WORKSPACE,
              organization: { id: WORKSPACE, name: 'Blacksmith' } as never,
            }}
          >
            <ProjectsPage />
          </OrgProvider>
        ),
        children: [{ path: 'roster/:orgProjectId', element: <TeamProjectDetailPage /> }],
      },
    ],
    { initialEntries: entries, initialIndex: entries.length - 1 },
  )
}

describe('TeamProjectDetailPage', () => {
  it('should open the project over the list with its panels in the rail', async () => {
    mockProject()
    render(`/${WORKSPACE}/projects/roster/${PROJECT}`)

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByRole('button', { name: /Activity/ })).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: /Developers/ })).toBeInTheDocument()
    // The list is still mounted behind the modal.
    expect(await screen.findByRole('link', { name: /^Ledger/, hidden: true })).toHaveAttribute(
      'href',
      `/${WORKSPACE}/projects/roster/${PROJECT}`,
    )
  })

  it('should list the sprints with the board each of them landed', async () => {
    mockProject()
    const { user } = render(`/${WORKSPACE}/projects/roster/${PROJECT}`)

    await user.click(await screen.findByRole('button', { name: /Sprints/ }))

    expect(await screen.findByText('Checkout rewrite')).toBeInTheDocument()
    expect(screen.getByText('Groundwork')).toBeInTheDocument()
    // The counts ride with the rows.
    expect(screen.getByText('9 / 14')).toBeInTheDocument()
    expect(screen.getByText('10 / 10')).toBeInTheDocument()
    expect(screen.getByText('Running')).toBeInTheDocument()
  })

  it('should open a sprint beside the list, with its brief', async () => {
    mockProject()
    const { user } = render(`/${WORKSPACE}/projects/roster/${PROJECT}`)

    await user.click(await screen.findByRole('button', { name: /Sprints/ }))
    await user.click(await screen.findByText('Checkout rewrite'))

    // The brief, and the way through to the board it belongs to.
    expect(await screen.findByText('What we are building')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Open the sprint board/ })).toHaveAttribute(
      'href',
      `/${WORKSPACE}/projects/${PROJECT}/sprints/s2`,
    )
  })

  it('should archive a sprint from the sprint it opened, not from the list', async () => {
    mockProject()
    const archived: string[] = []
    server.use(
      http.post(`${API}/api/organizations/:orgId/projects/:projectId/sprints/:sprintId/archive/`, ({ params }) => {
        archived.push(String(params.sprintId))
        return HttpResponse.json({ id: params.sprintId, status: 'archived' })
      }),
    )
    const { user } = render(`/${WORKSPACE}/projects/roster/${PROJECT}`)

    // The list itself carries no destructive control…
    await user.click(await screen.findByRole('button', { name: /Sprints/ }))
    await screen.findByText('Checkout rewrite')
    expect(screen.queryByRole('button', { name: 'Archive' })).toBeNull()

    // …the sprint does, once it is open and read, and it asks first.
    await user.click(screen.getByText('Checkout rewrite'))
    await user.click(await screen.findByRole('button', { name: 'Archive' }))
    expect(archived).toEqual([])

    expect(await screen.findByText(/keeps its board and its history/)).toBeInTheDocument()
    // The dialog's own button, not the footer's — the dialog is a
    // portal, so it is the later of the two.
    const buttons = screen.getAllByRole('button', { name: 'Archive' })
    await user.click(buttons.at(-1)!)

    expect(archived).toEqual(['s2'])
  })

  it('should keep the danger zone for the project itself', async () => {
    mockProject()
    const { user } = render(`/${WORKSPACE}/projects/roster/${PROJECT}`)

    await user.click(await screen.findByRole('button', { name: /Retire this project/ }))

    expect(await screen.findByRole('button', { name: 'Archive project' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete project' })).toBeInTheDocument()
  })

  it('should say whose project it is at the top of the rail', async () => {
    mockProject()
    render(`/${WORKSPACE}/projects/roster/${PROJECT}`)

    const dialog = await screen.findByRole('dialog')
    // The rail names the project; the pane names the panel.
    expect(await within(dialog).findByText('Ledger')).toBeInTheDocument()
    expect(within(dialog).getByText('team/ledger')).toBeInTheDocument()
    expect(within(dialog).getByRole('heading', { name: 'Overview' })).toBeInTheDocument()
  })

  it('should give the feed its list and nothing else', async () => {
    mockProject()
    const { user } = render(`/${WORKSPACE}/projects/roster/${PROJECT}`)

    // The overview counts the people on it…
    expect(await screen.findByText('people')).toBeInTheDocument()

    await user.click(await screen.findByRole('button', { name: /Activity/ }))

    // …and the feed does not answer it again.
    expect(screen.queryByText('people')).not.toBeInTheDocument()
  })

  it('should put the panel it is showing in the URL', async () => {
    mockProject()
    const { user, router } = render(`/${WORKSPACE}/projects/roster/${PROJECT}`)

    await user.click(await screen.findByRole('button', { name: /Activity/ }))

    expect(router.state.location.search).toBe('?view=activity')
  })

  it('should go back where it was opened from when it is closed', async () => {
    mockProject()
    const { user, router } = render(`/${WORKSPACE}/projects/roster/${PROJECT}`, `/${WORKSPACE}`)

    await user.click(await screen.findByRole('button', { name: /close/i }))

    expect(router.state.location.pathname).toBe(`/${WORKSPACE}`)
  })

  it('should land on the list when there is nowhere to go back to', async () => {
    mockProject()
    const { user, router } = render(`/${WORKSPACE}/projects/roster/${PROJECT}`)

    await user.click(await screen.findByRole('button', { name: /close/i }))

    expect(router.state.location.pathname).toBe(`/${WORKSPACE}/projects`)
  })
})
