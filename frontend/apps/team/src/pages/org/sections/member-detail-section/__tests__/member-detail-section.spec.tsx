/**
 * A member opens over the list as a small modal: who they are, the projects they are on with their discipline on each and a
 * way to change it, put them on another or take them off one, and taking them off the workspace.
 */
import { describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen, waitFor, within } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { OrgProvider } from '../../../components/org-context'
import MembersSection from '../../members-section'
import MemberDetailSection from '..'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const WORKSPACE = 'ws-1'

const PROJECTS = [
  {
    project_id: 'proj-ledger',
    project_name: 'Ledger',
    project_repo_full_name: 'team/ledger',
    project_specialization: 'backend',
    project_archetype: 'service',
    project_created_at: '2026-01-01T00:00:00Z',
    joined_at: '2026-01-01T00:00:00Z',
    membership_id: 'm-ledger',
    is_project_owner: false,
    discipline: 'backend',
    is_invited: false,
  },
  {
    project_id: 'proj-portal',
    project_name: 'Portal',
    project_repo_full_name: 'team/portal',
    project_specialization: 'frontend',
    project_archetype: 'app',
    project_created_at: '2026-02-01T00:00:00Z',
    joined_at: '2026-02-01T00:00:00Z',
    membership_id: 'm-portal',
    is_project_owner: true,
    discipline: '',
    is_invited: false,
  },
]

function mockDetailReads(projects: object[] = PROJECTS) {
  server.use(
    http.get(`${API}/api/organizations/:orgId/members/work/`, () =>
      HttpResponse.json({ count: 0, total_pages: 1, page: 1, page_size: 20, results: [] }),
    ),
    http.get(`${API}/api/organizations/:orgId/members/:userId/projects/`, () => HttpResponse.json(projects)),
  )
}

function render(path: string, from?: string) {
  // The dashboard's roster rows carry where they were opened from, the
  // way the app's overlay routes do.
  const entries = from ? [from, { pathname: path, state: { backgroundLocation: { pathname: from } } }] : [path]

  return renderRoute(
    [
      { path: '/:workspaceId', element: <div>Dashboard</div> },
      { path: '/:workspaceId/projects/:projectId', element: <div>Project home</div> },
      {
        path: '/:workspaceId/settings/members',
        element: (
          <OrgProvider
            value={{
              workspaceId: WORKSPACE,
              organization: { id: WORKSPACE, name: 'Blacksmith' },
            }}
          >
            <MembersSection />
          </OrgProvider>
        ),
        children: [{ path: ':memberId', element: <MemberDetailSection /> }],
      },
    ],
    { initialEntries: entries, initialIndex: entries.length - 1 },
  )
}

describe('MemberDetailSection', () => {
  it('should open the member over the list with who they are and their projects', async () => {
    mockDetailReads()
    render(`/${WORKSPACE}/settings/members/enrollment-1`)

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText(/ada@team.dev/)).toBeInTheDocument()
    expect(within(dialog).getByText(/Joined/)).toBeInTheDocument()
    expect(await within(dialog).findByText('Ledger')).toBeInTheDocument()
    expect(within(dialog).getByText('Portal')).toBeInTheDocument()
    expect(screen.getByText(/what they are working on/)).toBeInTheDocument()
  })

  it('should unfold a project to its details and open it from there', async () => {
    mockDetailReads()
    const { user, router } = render(`/${WORKSPACE}/settings/members/enrollment-1`)

    const row = (await screen.findByText('Ledger')).closest('[aria-expanded]') as HTMLElement
    expect(row).toHaveAttribute('aria-expanded', 'false')
    await user.click(row)
    expect(row).toHaveAttribute('aria-expanded', 'true')
    expect(await screen.findByText('team/ledger')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Open project' }))

    expect(await screen.findByText('Project home')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/${WORKSPACE}/projects/proj-ledger`)
  })

  it('should take them off a project once confirmed, but never one they created', async () => {
    mockDetailReads()
    const removed = vi.fn()
    server.use(
      http.delete(`${API}/api/projects/:projectId/members/:membershipId/`, ({ params }) => {
        removed(params.projectId, params.membershipId)
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { user } = render(`/${WORKSPACE}/settings/members/enrollment-1`)

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('No discipline yet · Creator')).toBeInTheDocument()
    await user.click(within(dialog).getByText('Portal'))
    expect(await within(dialog).findByText(/They made it/)).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: 'Remove from Portal' })).toBeNull()
    await user.click(within(dialog).getByText('Ledger'))
    await user.click(await within(dialog).findByRole('button', { name: 'Remove from Ledger' }))
    const confirm = await screen.findByRole('dialog', { name: 'Remove them from Ledger?' })
    await user.click(within(confirm).getByRole('button', { name: 'Remove' }))

    await waitFor(() => expect(removed).toHaveBeenCalledWith('proj-ledger', 'm-ledger'))
  })

  it('should put them on a workspace project they are not on yet', async () => {
    mockDetailReads()
    const added = vi.fn()
    server.use(
      http.get(`${API}/api/projects/`, ({ request }) => {
        const workspace = new URL(request.url).searchParams.get('organization')
        const results = [
          { id: 'proj-ledger', name: 'Ledger', organization: WORKSPACE },
          { id: 'proj-atlas', name: 'Atlas', organization: WORKSPACE },
          { id: 'proj-elsewhere', name: 'Elsewhere', organization: 'ws-other' },
        ].filter((project) => !workspace || project.organization === workspace)
        return HttpResponse.json({ count: results.length, total_pages: 1, page: 1, page_size: 200, results })
      }),
      http.post(`${API}/api/projects/:projectId/members/`, async ({ params, request }) => {
        added(params.projectId, await request.json())
        return HttpResponse.json({}, { status: 201 })
      }),
    )
    const { user } = render(`/${WORKSPACE}/settings/members/enrollment-1`)

    const dialog = await screen.findByRole('dialog')
    await user.click(await within(dialog).findByRole('button', { name: 'Add to project' }))
    expect(screen.queryByRole('menuitem', { name: 'Ledger' })).toBeNull()
    expect(screen.queryByRole('menuitem', { name: 'Elsewhere' })).toBeNull()
    await user.click(await screen.findByRole('menuitem', { name: 'Atlas' }))

    await waitFor(() => expect(added).toHaveBeenCalledWith('proj-atlas', { user_id: expect.any(Number) }))
  })

  it('should line up projects for someone invited, to join when they accept, and take one away', async () => {
    const added = vi.fn()
    const removed = vi.fn()
    server.use(
      http.get(`${API}/api/projects/`, () =>
        HttpResponse.json({
          count: 2,
          total_pages: 1,
          page: 1,
          page_size: 200,
          results: [
            { id: 'proj-ledger', name: 'Ledger', organization: WORKSPACE },
            { id: 'proj-atlas', name: 'Atlas', organization: WORKSPACE },
          ],
        }),
      ),
      http.get(`${API}/api/organizations/:orgId/enrollments/:enrollmentId/projects/`, () =>
        HttpResponse.json([{ ...PROJECTS[0], membership_id: null, discipline: '', is_invited: true }]),
      ),
      http.post(`${API}/api/organizations/:orgId/enrollments/:enrollmentId/projects/`, async ({ params, request }) => {
        added(params.enrollmentId, await request.json())
        return HttpResponse.json({}, { status: 201 })
      }),
      http.delete(`${API}/api/organizations/:orgId/enrollments/:enrollmentId/projects/:projectId/`, ({ params }) => {
        removed(params.enrollmentId, params.projectId)
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { user } = render(`/${WORKSPACE}/settings/members/enrollment-2`)

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('Joins when they accept')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Add to project' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Atlas' }))
    await waitFor(() => expect(added).toHaveBeenCalledWith('enrollment-2', { project_id: 'proj-atlas' }))

    await user.click(within(dialog).getByText('Ledger'))
    await user.click(await within(dialog).findByRole('button', { name: 'Remove from Ledger' }))
    const confirm = await screen.findByRole('dialog', { name: 'Take Ledger off their invite?' })
    await user.click(within(confirm).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(removed).toHaveBeenCalledWith('enrollment-2', 'proj-ledger'))
  })

  it('should give them another discipline on one of their projects', async () => {
    mockDetailReads()
    const changed = vi.fn()
    server.use(
      http.patch(`${API}/api/projects/:projectId/members/:membershipId/`, async ({ params, request }) => {
        changed(params.projectId, params.membershipId, await request.json())
        return HttpResponse.json({})
      }),
    )
    const { user } = render(`/${WORKSPACE}/settings/members/enrollment-1`)

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('No discipline yet · Creator')).toBeInTheDocument()
    await user.click(within(dialog).getByText('Ledger'))
    await user.click(await within(dialog).findByRole('button', { name: 'Discipline on Ledger: Backend' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Design' }))

    await waitFor(() => expect(changed).toHaveBeenCalledWith('proj-ledger', 'm-ledger', { discipline: 'design' }))
  })

  it('should say so when the member is not on a project yet', async () => {
    mockDetailReads([])
    render(`/${WORKSPACE}/settings/members/enrollment-1`)

    expect(await screen.findByText('Not on a project yet.')).toBeInTheDocument()
  })

  it('should land back on the list once they are removed from the workspace', async () => {
    mockDetailReads()
    const { user, router } = render(`/${WORKSPACE}/settings/members/enrollment-1`)

    await user.click(await screen.findByRole('button', { name: 'Remove from workspace' }))
    const confirm = await screen.findByRole('dialog', { name: /Remove ada@team.dev/ })
    await user.click(within(confirm).getByRole('button', { name: 'Remove' }))

    await waitFor(() => expect(router.state.location.pathname).toBe(`/${WORKSPACE}/settings/members`))
  })

  it('should go back where it was opened from when there is somewhere to go back to', async () => {
    mockDetailReads()
    const { user, router } = render(`/${WORKSPACE}/settings/members/enrollment-1`, `/${WORKSPACE}`)

    await user.click(await screen.findByRole('button', { name: /close/i }))

    expect(router.state.location.pathname).toBe(`/${WORKSPACE}`)
  })

  it('should land back on the list when the member is closed', async () => {
    mockDetailReads()
    const { user, router } = render(`/${WORKSPACE}/settings/members/enrollment-1`)

    await user.click(await screen.findByRole('button', { name: /close/i }))

    expect(router.state.location.pathname).toBe(`/${WORKSPACE}/settings/members`)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
