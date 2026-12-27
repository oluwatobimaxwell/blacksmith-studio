import { afterEach, describe, expect, it } from 'vitest'
import { format, subDays, addDays } from 'date-fns'
import { renderRoute, screen, waitFor } from '@blacksmith/test-utils'
import type { DeployTarget, Task } from '@blacksmith/api'
import { buildSprint, PROJECT_ID, SPRINT_ID, WORKSPACE_ID } from '@/__tests__/mocks/fixtures'
import { patchMockState } from '@/__tests__/mocks/state'
import { Path } from '@/router/paths'
import { AppProjectLinks } from '@/shared/project-links'
import type { ReactNode } from 'react'
import ProjectPage from '../project'
import { DeliverySection, EnvironmentsSection, PullRequestSection, SprintSection } from '../components'
import { useOverview } from '../hooks'

const iso = (date: Date) => format(date, 'yyyy-MM-dd')
const today = new Date()

/** The home under its head. */
function renderHome(element: ReactNode = <ProjectPage />) {
  return renderRoute([{ path: Path.ProjectOverview, element: <AppProjectLinks>{element}</AppProjectLinks> }], {
    initialEntries: [`/${WORKSPACE_ID}/projects/${PROJECT_ID}/overview`],
  })
}

type Overview = ReturnType<typeof useOverview>

/** One of the sections kept off the home, to become a widget, drawn from the project as the home reads it. */
function Section({ children }: { children: (overview: Overview) => ReactNode }) {
  const overview = useOverview()
  return <>{overview.isLoading ? null : children(overview)}</>
}

const renderSection = (children: (overview: Overview) => ReactNode) => renderHome(<Section>{children}</Section>)

const running = () =>
  buildSprint({
    status: 'active',
    start_date: iso(subDays(today, 4)),
    end_date: iso(addDays(today, 5)),
    task_counts: {
      total: 3,
      draft: 0,
      todo: 1,
      in_progress: 0,
      in_review: 0,
      walkthrough: 0,
      qa: 0,
      design_review: 0,
      backlog: 0,
      plan: 0,
      specs: 0,
      build: 0,
      review: 0,
      test: 0,
      deploy: 0,
      maintain: 0,
      blocked: 1,
      completed: 1,
      cancelled: 0,
    },
  })

const task = (over: Partial<Task>): Task =>
  ({
    id: 'task-1',
    sprint: SPRINT_ID,
    code: 'PAY-1',
    title: 'A task',
    status: 'todo',
    assignee_user: null,
    created_at: subDays(today, 6).toISOString(),
    updated_at: subDays(today, 3).toISOString(),
    completed_at: null,
    github_pr_number: null,
    github_pr_url: '',
    pull_request_status: null,
    latest_review_result: null,
    due_date: null,
    waits_on: [],
    ...over,
  }) as Task

const failingStaging = {
  id: 'env-1',
  kind: 'staging',
  branch: 'main',
  name: 'Staging',
  live: null,
  infrastructure: 'inf-1',
  runtime: { state: 'none', detail: '' },
  needs_redeploy: false,
  deploy_refusal: '',
  latest: {
    id: 'dep-2',
    state: 'failed',
    commit_message: 'Migrate payments',
    commit_sha: 'abc1234',
    created_at: today.toISOString(),
    finished_at: today.toISOString(),
    url: '',
  },
} as unknown as DeployTarget

afterEach(() => {
  window.localStorage.clear()
})

describe('ProjectPage', () => {
  it('should open on the overview alone, how it stands in one line and what waits on you, with no tabs', async () => {
    patchMockState({
      sprints: [running()],
      tasks: [task({ id: 't2', code: 'PAY-9', title: 'Payment webhooks', status: 'blocked' })],
    })
    renderHome()

    expect(await screen.findByText(/Sprint \d+ at risk/)).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /Overview|Delivery|Pull requests/ })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Waiting on you' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'How the project stands' })).toBeInTheDocument()
  })

  it('should show the running sprint itself in the sprint section, on its tasks', async () => {
    patchMockState({
      sprints: [running()],
      tasks: [task({ id: 't2', code: 'PAY-9', title: 'Payment webhooks', status: 'blocked' })],
    })
    renderSection((overview) => <SprintSection {...overview} />)

    expect(await screen.findByRole('tab', { name: /Tasks/ })).toBeInTheDocument()
    expect((await screen.findAllByText('Payment webhooks')).length).toBeGreaterThan(0)
    expect(screen.queryByRole('heading', { name: 'Sprint', level: 1 })).not.toBeInTheDocument()
  })

  it('should show the sprint empty state in the sprint section while none runs', async () => {
    patchMockState({ sprints: [], environments: [failingStaging] })
    renderSection((overview) => <SprintSection {...overview} />)

    expect(await screen.findByText('No sprints yet')).toBeInTheDocument()
    expect(screen.getByText(/A sprint is two weeks of work toward one clear goal/)).toBeInTheDocument()
  })

  it('should put a failed deploy and a blocked task in what needs the reader', async () => {
    patchMockState({
      sprints: [running()],
      tasks: [task({ id: 't2', code: 'PAY-9', title: 'Payment webhooks', status: 'blocked' })],
      environments: [failingStaging],
    })
    renderHome()

    expect(await screen.findByText('The newest deploy failed')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /Payment webhooks/ })).toHaveAttribute(
      'href',
      expect.stringContaining('ticket=t2'),
    )
    expect(screen.getByRole('link', { name: /The newest deploy failed/ })).toBeInTheDocument()
  })

  it('should show one empty state, and no tabs, for a project with no sprint, doc or environment', async () => {
    patchMockState({ sprints: [] })
    const { user } = renderHome()

    expect(await screen.findByText('Nothing here yet')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Get started/ }))

    expect(await screen.findByRole('menuitem', { name: /Add an environment/ })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Open the code studio/ })).toBeInTheDocument()
  })

  it('should show the overview for a project with an environment but no sprint yet', async () => {
    patchMockState({ sprints: [], environments: [failingStaging] })
    renderHome()

    expect(await screen.findByRole('region', { name: 'Waiting on you' })).toBeInTheDocument()
    expect(screen.queryByText('Nothing here yet')).not.toBeInTheDocument()
  })

  it("should show the window's figures in the delivery section, saying a change only when there is one", async () => {
    patchMockState({ sprints: [running()] })
    renderHome(<DeliverySection />)

    expect((await screen.findAllByText('Tasks shipped')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Pull requests merged').length).toBeGreaterThan(0)
    expect(screen.queryByText('No change')).not.toBeInTheDocument()
  })

  it('should offer the steps that have pull requests as a filter, narrowing the list to a step when one is picked', async () => {
    patchMockState({
      sprints: [running()],
      tasks: [
        task({
          id: 't4',
          code: 'PAY-13',
          title: 'Invoice PDF',
          github_pr_number: 49,
          pull_request_status: 'open',
          latest_review_result: 'approved',
        }),
      ],
    })
    const { user } = renderSection((overview) => (
      <PullRequestSection
        pullRequests={overview.pullRequests}
        taskHref={overview.taskHref}
        previewHref={overview.previewHref}
      />
    ))

    expect(await screen.findByText('Invoice PDF')).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /Drafts/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: /Ready to merge/ }))
    expect(screen.getByRole('tab', { name: /Ready to merge/ })).toHaveAttribute('aria-selected', 'true')
  })

  it('should list where the project runs in the environments section', async () => {
    patchMockState({ sprints: [running()], environments: [failingStaging] })
    renderSection((overview) => (
      <EnvironmentsSection
        environments={overview.environments}
        isLoading={overview.isLoadingEnvironments}
        infrastructuresHref="/infrastructures"
      />
    ))

    expect((await screen.findAllByText('Staging')).length).toBeGreaterThan(0)
    expect(screen.getByText('Newest deploy failed')).toBeInTheDocument()
  })

  it('should say what changed since the reader last looked, until they mark it seen', async () => {
    window.localStorage.setItem(`project:${PROJECT_ID}:seen-at`, JSON.stringify(subDays(today, 2).toISOString()))
    patchMockState({ sprints: [running()], environments: [failingStaging] })
    const { user } = renderHome()

    expect(await screen.findByText(/Since you looked/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Staging deploy failed' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Mark as seen' }))

    await waitFor(() => expect(screen.queryByText(/Since you looked/)).not.toBeInTheDocument())
  })
})
