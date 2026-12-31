import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen, within } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { OrgProvider } from '../../../components/org-context'
import OverviewSection from '../overview-section'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const WORKSPACE = '11111111-1111-1111-1111-111111111111'

const GRANTED = { state: true, reason: '' }

/** Who is looking: their capabilities in the workspace. */
function signInAs(...granted: string[]) {
  server.use(
    http.get(`${API}/api/organizations/:org/capabilities/`, () =>
      HttpResponse.json({ capabilities: Object.fromEntries(granted.map((slug) => [slug, GRANTED])) }),
    ),
  )
}

function renderOverview() {
  return renderRoute(
    [
      {
        path: '/:workspaceId',
        element: (
          <OrgProvider value={{ workspaceId: WORKSPACE, organization: { id: WORKSPACE, name: 'Forge' } }}>
            <OverviewSection />
          </OrgProvider>
        ),
      },
    ],
    { initialEntries: [`/${WORKSPACE}`] },
  )
}

describe("a team workspace's overview", () => {
  it('should show what needs someone first, then every project as a card, and nothing about levels', async () => {
    const sprint = {
      id: 's4',
      name: 'Sprint 4',
      number: 4,
      end_date: null,
      health: 'off_track',
      tasks_done: 4,
      tasks_total: 10,
    }
    const pullRequests = { approved: 2, changes: 0, review: 1, draft: 0 }
    const failed = { id: 'd1', state: 'failed', commit_sha: 'abc1234' }
    server.use(
      http.get(`${API}/api/organizations/:org/work-overview/`, () =>
        HttpResponse.json({
          projects: [
            {
              id: 'p1',
              name: 'Payments',
              last_activity: null,
              sprint: null,
              pull_requests: { ...pullRequests, approved: 0, review: 0 },
              environments: [
                {
                  id: 'e1',
                  name: 'Production',
                  kind: 'production',
                  infrastructure: 'i1',
                  needs_redeploy: false,
                  deploy_refusal: '',
                  latest: failed,
                  live: null,
                  runtime: null,
                },
              ],
            },
            { id: 'p2', name: 'Atlas', last_activity: null, sprint, pull_requests: pullRequests, environments: [] },
          ],
        }),
      ),
    )
    signInAs('can_manage_members', 'can_manage_team_projects')
    renderOverview()

    const needs = await screen.findByRole('region', { name: 'Needs you' })
    expect(within(needs).getByText('Payments · Production: The newest deploy failed')).toBeInTheDocument()
    expect(within(needs).getByText('Atlas · Sprint 4 is off track')).toBeInTheDocument()
    expect(within(needs).getByRole('link', { name: /Atlas · Sprint 4/ })).toHaveAttribute(
      'href',
      `/${WORKSPACE}/projects/p2/sprints/s4`,
    )
    const projects = screen.getByRole('region', { name: 'Projects' })
    expect(within(projects).getByRole('link', { name: /^Payments/ })).toHaveAttribute(
      'href',
      `/${WORKSPACE}/projects/p1`,
    )
    expect(within(projects).getByRole('link', { name: /Payments.*Production: Failed/ })).toBeInTheDocument()
    expect(within(projects).getByRole('link', { name: /Atlas.*Sprint 4/ })).toBeInTheDocument()
    expect(screen.queryByText('Your team')).not.toBeInTheDocument()
    expect(screen.queryByText(/level/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Last 30 days' })).not.toBeInTheDocument()
  })

  it('should leave out what needs you when nothing does, and find a project by its name', async () => {
    server.use(
      http.get(`${API}/api/organizations/:org/work-overview/`, () =>
        HttpResponse.json({
          projects: ['Payments', 'Atlas'].map((name, at) => ({
            id: `p${at}`,
            name,
            last_activity: null,
            sprint: null,
            environments: [],
            pull_requests: { approved: 0, changes: 0, review: 0, draft: 0 },
          })),
        }),
      ),
    )
    signInAs()
    const { user } = renderOverview()

    expect(await screen.findByRole('link', { name: /^Atlas/ })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Needs you' })).not.toBeInTheDocument()
    await user.type(screen.getByPlaceholderText('Search for a project'), 'pay')
    expect(screen.getByRole('link', { name: /^Payments/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^Atlas/ })).not.toBeInTheDocument()
  })
})
