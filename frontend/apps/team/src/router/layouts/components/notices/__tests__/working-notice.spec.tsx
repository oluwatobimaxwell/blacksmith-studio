/**
 * The chip in the project's bar that says a teammate is working, and the drawer behind it. Driven through the real
 * provider: the interesting part is the wiring, a snapshot, a roster of agents and a drawer owned by neither.
 */

import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen, waitFor } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { RunDrawerProvider } from '@/shared/components/run-drawer'
import { ProjectNotices } from '../components/project-notices'
import { useWorkingNotice } from '../hooks'

/** The working notice alone, as the sidebar shows it. */
function Working() {
  const working = useWorkingNotice()
  return <ProjectNotices notices={{ github: null, codeSandbox: null, working, hasAny: Boolean(working) }} />
}

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const PROJECT = 'p-1'
const WORKSPACE = 'w-1'

function run(over: Record<string, unknown> = {}) {
  return {
    run_id: 'r-1',
    task_id: 't-1',
    sprint_id: 's-1',
    task_code: 'TXN-001',
    task_title: 'Slots stop double-booking',
    agent_slug: 'lars',
    state: 'running',
    sandbox_state: 'ready',
    conversation_id: null,
    since: Date.now() / 1000 - 120,
    ...over,
  }
}

function mockRuns(runs: Record<string, unknown>[]) {
  server.use(
    http.get(`${API}/api/tasks/projects/:projectId/active-runs`, () =>
      HttpResponse.json({ project_id: PROJECT, runs }),
    ),
  )
}

function review(over: Record<string, unknown> = {}) {
  return {
    pr_number: 19,
    task_id: 't-9',
    sprint_id: 's-1',
    task_code: 'TXN-009',
    state: 'reviewing',
    since: null,
    ...over,
  }
}

function mockReviews(reviews: Record<string, unknown>[]) {
  server.use(
    http.get(`${API}/api/github/projects/:projectId/active-reviews`, () =>
      HttpResponse.json({ project_id: PROJECT, reviews }),
    ),
  )
}

function renderNotice() {
  return renderRoute(
    [
      {
        path: '/:workspaceId/projects/:projectId',
        element: (
          <RunDrawerProvider
            projectId={PROJECT}
            taskHref={(sprintId, taskId) => `/sprints/${sprintId}/tasks/${taskId}`}
          >
            <Working />
          </RunDrawerProvider>
        ),
      },
      { path: '*', element: <div>elsewhere</div> },
    ],
    { initialEntries: [`/${WORKSPACE}/projects/${PROJECT}`] },
  )
}

/** Renders the notice and opens its chip to what it says and offers. */
async function openNotice() {
  const rendered = renderNotice()
  await rendered.user.click(await screen.findByRole('button'))
  return rendered
}

describe('WorkingNotice', () => {
  it('should stay quiet when nobody is working', async () => {
    mockRuns([])
    renderNotice()

    await waitFor(() => expect(screen.queryByText(/is working on/)).not.toBeInTheDocument())
  })

  it('should name the agent while it works', async () => {
    mockRuns([run()])
    await openNotice()

    expect(await screen.findByText(/Agent is working on TXN-001/)).toBeInTheDocument()
  })

  it('should show runs by different agents as the one agent, with one face', async () => {
    mockRuns([run(), run({ run_id: 'r-2', task_id: 't-2', agent_slug: 'adaeze' })])
    await openNotice()

    expect(await screen.findByText(/is working on 2 tickets/)).toBeInTheDocument()
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
  })

  it('should not claim anybody is working while everything waits', async () => {
    mockRuns([run({ state: 'queued', sandbox_state: '' })])
    await openNotice()

    expect(await screen.findByText(/queued to work on TXN-001/)).toBeInTheDocument()
    expect(screen.queryByText(/is working on TXN-001/)).not.toBeInTheDocument()
  })

  it('should open a drawer listing every run, with the way into each', async () => {
    mockRuns([
      run(),
      run({
        run_id: 'r-2',
        task_id: 't-2',
        sprint_id: 's-2',
        task_code: 'TXN-002',
        task_title: 'Bookings survive a refresh',
        agent_slug: 'adaeze',
      }),
    ])
    const { user } = await openNotice()

    await user.click(await screen.findByRole('button', { name: 'View all' }))

    expect(await screen.findByText('Slots stop double-booking')).toBeInTheDocument()
    expect(screen.getByText('Bookings survive a refresh')).toBeInTheDocument()
    const links = screen.getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      `/${WORKSPACE}/projects/${PROJECT}/sprints/s-1/tasks/t-1/studio`,
      `/${WORKSPACE}/projects/${PROJECT}/sprints/s-2/tasks/t-2/studio`,
    ])
  })

  it('should say a container coming up is not somebody working yet', async () => {
    mockRuns([run({ sandbox_state: 'pending' })])
    const { user } = await openNotice()

    await user.click(await screen.findByRole('button', { name: 'View work' }))

    expect(await screen.findByText('Starting up')).toBeInTheDocument()
  })

  it('should say a review in the same chip', async () => {
    mockRuns([])
    mockReviews([review()])
    await openNotice()

    expect(await screen.findByText(/Agent is reviewing TXN-009 \(PR #19\)/)).toBeInTheDocument()
    expect(screen.queryByText(/watch the work/)).not.toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'View review' })).toBeInTheDocument()
  })

  it("should count a review among the agent's work", async () => {
    mockRuns([
      run({ agent_slug: 'adaeze' }),
      run({ run_id: 'r-2', task_id: 't-2', task_code: 'TXN-002', agent_slug: 'adaeze' }),
    ])
    mockReviews([review()])
    await openNotice()

    expect(await screen.findByText(/is working on 3 things/)).toBeInTheDocument()
  })

  it('should list tickets and reviews in the one drawer', async () => {
    mockRuns([run({ agent_slug: 'adaeze' })])
    mockReviews([review()])
    const { user } = await openNotice()

    await user.click(await screen.findByRole('button', { name: 'View all' }))

    expect(await screen.findByText('Slots stop double-booking')).toBeInTheDocument()
    expect(screen.getByText('PR #19')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /stop review/i })).toBeInTheDocument()
  })

  it('should stop claiming a stopped review is still running', async () => {
    mockRuns([])
    mockReviews([review({ state: 'cancelled' })])
    await openNotice()

    expect(await screen.findByText(/Stopping the review on TXN-009/)).toBeInTheDocument()
    expect(await screen.findByText(/nothing will be posted/i)).toBeInTheDocument()
    expect(screen.queryByText(/is reviewing/)).not.toBeInTheDocument()
  })
})
