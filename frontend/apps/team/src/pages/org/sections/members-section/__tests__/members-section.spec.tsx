import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen, within } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { OrgProvider } from '../../../components/org-context'
import MembersSection from '../members-section'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const WORKSPACE = 'ws-1'

function member(overrides: Record<string, unknown>) {
  return {
    user_id: 1,
    member_id: 'm1',
    name: 'Ada Okoro',
    email: 'ada@forge.dev',
    avatar_url: '',
    state: 'working',
    status: 'active',
    invited_at: null,
    accepted_at: '2026-11-01T00:00:00Z',
    last_active_at: new Date().toISOString(),
    calls: 40,
    credits: 9,
    previous_calls: 0,
    previous_credits: 0,
    level: 3,
    projects: [{ id: 'p1', name: 'Payments', level: 3, discipline: '' }],
    current_task: null,
    tasks_done: 0,
    prs_merged: 0,
    ...overrides,
  }
}

function mockMembers(byState: Record<string, unknown[]>, members = 2) {
  const asked: URL[] = []
  server.use(
    http.get(`${API}/api/organizations/:orgId/members/work/`, ({ request }) => {
      const url = new URL(request.url)
      asked.push(url)
      const results = byState[url.searchParams.get('state') ?? 'all'] ?? []
      return HttpResponse.json({ count: results.length, total_pages: 1, page: 1, page_size: 20, results })
    }),
    http.get(`${API}/api/organizations/:orgId/member-summary/`, () =>
      HttpResponse.json({
        members,
        working: 1,
        attention: 1,
        quiet: 1,
        invited: 0,
        never_started: 0,
        calls: 0,
        credits: 0,
        previous_calls: 0,
        previous_credits: 0,
      }),
    ),
  )
  return asked
}

function render() {
  return renderRoute(
    [
      {
        path: '/:workspaceId/settings/members',
        element: (
          <OrgProvider value={{ workspaceId: WORKSPACE, organization: { id: WORKSPACE, name: 'Forge' } }}>
            <MembersSection />
          </OrgProvider>
        ),
      },
    ],
    { initialEntries: [`/${WORKSPACE}/settings/members`] },
  )
}

describe('the Members page', () => {
  it('should show each member on their task with their week, and nothing about levels or spend', async () => {
    mockMembers({
      all: [
        member({
          current_task: {
            id: 't1',
            code: 'PAY-12',
            title: 'Checkout form',
            status: 'in_progress',
            project_id: 'p1',
            project_name: 'Payments',
            sprint_id: 's1',
            completed_at: null,
          },
          tasks_done: 6,
          prs_merged: 3,
        }),
        member({
          member_id: 'm2',
          user_id: 2,
          name: 'Ben Mensah',
          state: 'quiet',
          last_active_at: '2026-11-01T00:00:00Z',
        }),
      ],
    })
    render()

    expect(await screen.findByText('On PAY-12 · Checkout form')).toBeInTheDocument()
    expect(screen.getByLabelText('6 tasks done this week')).toBeInTheDocument()
    expect(screen.getByLabelText('3 pull requests merged this week')).toBeInTheDocument()
    expect(screen.getByText(/^Quiet for/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Ada Okoro/ })).toHaveAttribute(
      'href',
      `/${WORKSPACE}/settings/members/m1`,
    )
    expect(screen.queryByText('L3')).not.toBeInTheDocument()
    expect(screen.queryByText(/calls/)).not.toBeInTheDocument()
  })

  it('should ask for the members who need someone when that slice is picked', async () => {
    const asked = mockMembers({
      all: [member({})],
      attention: [member({ member_id: 'm2', name: 'Ben Mensah', state: 'quiet' })],
    })
    const { user } = render()

    await screen.findByText('Ada Okoro')
    await user.click(screen.getByRole('tab', { name: 'Needs you · 1' }))

    expect(await screen.findByText('Ben Mensah')).toBeInTheDocument()
    expect(asked.at(-1)?.searchParams.get('state')).toBe('attention')
  })

  it('should say what each member does beside where they work', async () => {
    mockMembers({
      all: [
        member({
          projects: [
            { id: 'p1', name: 'Payments', level: 3, discipline: 'backend' },
            { id: 'p2', name: 'Portal', level: 3, discipline: 'design' },
          ],
        }),
      ],
    })
    render()

    expect(await screen.findByText('Backend, Design · Payments, Portal')).toBeInTheDocument()
  })

  it("should not offer the disciplines to someone who doesn't run the settings", async () => {
    mockMembers({ all: [member({})] })
    const { user } = render()

    await screen.findByText('Ada Okoro')
    expect(screen.getByRole('button', { name: 'Invite' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'More ways to manage members' }))
    expect(await screen.findByRole('menuitem', { name: 'Invite from CSV' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Manage disciplines' })).not.toBeInTheDocument()
  })

  it('should open the disciplines in a drawer from the menu beside Invite', async () => {
    mockMembers({ all: [member({})] })
    server.use(
      http.get(`${API}/api/organizations/:orgId/capabilities/`, () =>
        HttpResponse.json({
          capabilities: {
            can_manage_org_settings: { state: true, reason: '' },
            can_manage_members: { state: true, reason: '' },
          },
        }),
      ),
    )
    const { user } = render()

    await user.click(await screen.findByRole('button', { name: 'More ways to manage members' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Manage disciplines' }))

    const drawer = await screen.findByRole('dialog', { name: /Disciplines/ })
    expect(await within(drawer).findByText('Design')).toBeInTheDocument()
    expect(within(drawer).getByRole('button', { name: 'Add discipline' })).toBeInTheDocument()
  })

  it('should be its empty state alone when nobody is in the workspace', async () => {
    mockMembers({ all: [] }, 0)
    render()

    expect(await screen.findByText('Nobody here yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Invite a member' })).toBeInTheDocument()
    expect(screen.queryByPlaceholderText('Search members')).not.toBeInTheDocument()
  })

  it('should say when nobody matches the search', async () => {
    mockMembers({ all: [] })
    const { user } = render()

    await user.type(await screen.findByPlaceholderText('Search members'), 'zzz')

    expect(await screen.findByText('Nobody matches')).toBeInTheDocument()
  })
})
