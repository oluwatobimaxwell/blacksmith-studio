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
  it("should show a team's work and infrastructure, what needs someone first, and nothing about levels", async () => {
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

    expect(await screen.findByText('1 environment down')).toBeInTheDocument()
    expect(screen.getByText('1 sprint off track')).toBeInTheDocument()
    const needs = screen.getByRole('region', { name: 'Needs you' })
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
    expect(within(projects).getByText('4 of 10 tasks')).toBeInTheDocument()
    expect(screen.getByText('Ready to merge')).toBeInTheDocument()
    expect(screen.queryByText('Your team')).not.toBeInTheDocument()
    expect(screen.queryByText(/level/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Last 30 days' })).not.toBeInTheDocument()
  })

  it('should say nothing needs anyone when the work is clear', async () => {
    server.use(
      http.get(`${API}/api/organizations/:org/work-overview/`, () =>
        HttpResponse.json({
          projects: [
            {
              id: 'p1',
              name: 'Payments',
              last_activity: null,
              sprint: null,
              environments: [],
              pull_requests: { approved: 0, changes: 0, review: 0, draft: 0 },
            },
          ],
        }),
      ),
    )
    signInAs()
    renderOverview()

    expect(await screen.findByText('Nothing needs you right now')).toBeInTheDocument()
    expect(screen.getByText('All clear')).toBeInTheDocument()
  })
})
