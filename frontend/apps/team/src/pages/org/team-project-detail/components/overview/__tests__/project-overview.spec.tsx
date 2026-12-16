/**
 * The admin's first read of a project.
 *
 * Every figure here is the server's. What is worth holding is that
 * the panel prints what it was given — every lane of the board including the empty
 * ones, and the running sprint's board as "done of total" — because
 * the moment it starts deriving any of it, the numbers become
 * numbers about a page.
 *
 * The failed-read branch is not here: `useApiQuery` retries twice
 * with backoff before an error surfaces — right in an app, and a
 * test that waits it out starves the ones running beside it.
 */
import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { render, screen } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { ProjectOverview } from '../project-overview'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const ORG = 'ws-1'
const PROJECT = 'proj-1'

const OVERVIEW = {
  days: 7,
  team: {
    days: 7,
    developers: 3,
    average_level: 2,
    lowest_level: 1,
    highest_level: 4,
    bands: [
      { level: 1, developers: 1 },
      { level: 2, developers: 1 },
      { level: 3, developers: 0 },
      { level: 4, developers: 1 },
      { level: 5, developers: 0 },
    ],
    updates: 9,
    level_moves: 2,
    last_update_at: '2026-09-19T00:00:00Z',
  },
  tasks: {
    days: 7,
    total: 24,
    open: 9,
    done: 13,
    completed: 5,
    unassigned_open: 2,
    by_status: [
      { status: 'draft', label: 'Draft', tasks: 0 },
      { status: 'todo', label: 'To do', tasks: 4 },
      { status: 'in_progress', label: 'In progress', tasks: 3 },
      { status: 'in_review', label: 'In review', tasks: 1 },
      { status: 'walkthrough', label: 'Walkthrough', tasks: 0 },
      { status: 'blocked', label: 'Blocked', tasks: 1 },
      { status: 'done', label: 'Done', tasks: 13 },
      { status: 'cancelled', label: 'Cancelled', tasks: 2 },
    ],
  },
  sprints: {
    total: 4,
    by_status: [
      { status: 'planned', label: 'Planned', sprints: 1 },
      { status: 'active', label: 'Active', sprints: 1 },
      { status: 'completed', label: 'Completed', sprints: 2 },
      { status: 'archived', label: 'Archived', sprints: 0 },
    ],
    current: {
      id: 's1',
      number: 4,
      name: 'Checkout rewrite',
      code: 'CHK',
      goal: 'Ship the new payment step',
      start_date: '2026-09-15',
      end_date: '2026-09-29',
      tasks: 14,
      tasks_done: 9,
      tasks_open: 5,
    },
  },
}

function mockOverview(overview: Record<string, unknown> = OVERVIEW) {
  server.use(
    http.get(`${API}/api/organizations/:orgId/projects/:projectId/overview/`, () => HttpResponse.json(overview)),
  )
}

describe('ProjectOverview', () => {
  it('should lead with the people and their updates, and no levels', async () => {
    mockOverview()
    render(<ProjectOverview orgId={ORG} projectId={PROJECT} />)

    expect(await screen.findByText('people')).toBeInTheDocument()
    expect(screen.getByText('updates · 7d')).toBeInTheDocument()
    expect(screen.queryByText(/^L\d$/)).not.toBeInTheDocument()
  })

  it('should count the board and name every lane', async () => {
    mockOverview()
    render(<ProjectOverview orgId={ORG} projectId={PROJECT} />)

    expect(await screen.findByText('tickets')).toBeInTheDocument()
    expect(screen.getByText('still open')).toBeInTheDocument()
    expect(screen.getByText('nobody on them')).toBeInTheDocument()
    // A lane nothing is in is still a lane.
    expect(screen.getByText('Draft')).toBeInTheDocument()
    // Walkthroughs are Blacksmith Experience's.
    expect(screen.queryByText('Walkthrough')).not.toBeInTheDocument()
    expect(screen.getByText('Cancelled')).toBeInTheDocument()
  })

  it('should give the running sprint its board as done of total', async () => {
    mockOverview()
    render(<ProjectOverview orgId={ORG} projectId={PROJECT} />)

    expect(await screen.findByText('Checkout rewrite')).toBeInTheDocument()
    expect(screen.getByText('Sprint 4')).toBeInTheDocument()
    expect(screen.getByText('9 / 14')).toBeInTheDocument()
    expect(screen.getByText('Ship the new payment step')).toBeInTheDocument()
  })

  it('should say when nothing is running', async () => {
    mockOverview({
      ...OVERVIEW,
      sprints: { ...OVERVIEW.sprints, current: null },
    })
    render(<ProjectOverview orgId={ORG} projectId={PROJECT} />)

    expect(await screen.findByText(/No sprint is running/)).toBeInTheDocument()
  })
})
