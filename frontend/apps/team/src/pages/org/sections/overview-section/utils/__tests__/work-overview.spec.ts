import { describe, expect, it } from 'vitest'
import type { EnvironmentGlance, WorkProject, WorkSprint } from '@blacksmith/api'
import { projectWorkLine } from '@/shared/utils/project-work-line'
import { workHeadline } from '../work-headline'
import { workTotals } from '../work-totals'

const NO_PRS = { approved: 0, changes: 0, review: 0, draft: 0 }

function sprint(overrides: Partial<WorkSprint> = {}): WorkSprint {
  return {
    id: 's1',
    name: 'Sprint 1',
    number: 1,
    end_date: null,
    health: 'on_track',
    tasks_done: 0,
    tasks_total: 0,
    ...overrides,
  } as WorkSprint
}

function environment(state: string | null): EnvironmentGlance {
  const latest = state ? { id: 'd1', state, commit_sha: 'abc1234' } : null
  return {
    id: 'e1',
    name: 'Production',
    kind: 'production',
    infrastructure: 'i1',
    needs_redeploy: false,
    deploy_refusal: '',
    latest,
    live: null,
    runtime: null,
  } as never
}

function project(overrides: Partial<WorkProject> = {}): WorkProject {
  return {
    id: 'p1',
    name: 'Atlas',
    last_activity: null,
    sprint: null,
    environments: [],
    pull_requests: NO_PRS,
    ...overrides,
  }
}

describe('workTotals', () => {
  it('should add up sprints, tasks and pull requests across projects', () => {
    const totals = workTotals([
      project({
        sprint: sprint({ tasks_done: 3, tasks_total: 4, health: 'off_track' }),
        pull_requests: { ...NO_PRS, approved: 1, review: 2 },
      }),
      project({ sprint: sprint({ tasks_done: 1, tasks_total: 6 }), pull_requests: { ...NO_PRS, review: 1 } }),
      project(),
    ])

    expect(totals).toMatchObject({
      projects: 3,
      running: 2,
      idle: 1,
      offTrack: 1,
      tasksDone: 4,
      tasksTotal: 10,
      pct: 40,
      openPullRequests: 4,
    })
    expect(totals.pullRequests).toEqual([
      { state: 'approved', count: 1 },
      { state: 'review', count: 3 },
    ])
  })

  it('should count an environment whose deploy failed with nothing live as down, and one never deployed as idle', () => {
    const totals = workTotals([project({ environments: [environment('failed'), environment(null)] })])

    expect(totals.environments).toEqual({ down: 1, attention: 0, up: 0, idle: 1 })
  })
})

describe('workHeadline', () => {
  it('should put what is down first and light the hero red', () => {
    const headline = workHeadline(workTotals([project({ environments: [environment('failed')], sprint: sprint() })]))

    expect(headline.tone).toBe('danger')
    expect(headline.chips.map((chip) => chip.text)).toEqual(['1 environment down', '1 sprint running'])
  })

  it('should say all clear when nothing is in trouble', () => {
    const headline = workHeadline(workTotals([project()]))

    expect(headline.tone).toBe('success')
    expect(headline.chips.map((chip) => chip.text)).toEqual(['All clear', 'No sprint running'])
  })
})

describe('projectWorkLine', () => {
  it('should say when the sprint ends', () => {
    expect(projectWorkLine(sprint({ number: 4, end_date: '2026-11-28' }), new Date('2026-11-25'))).toBe(
      'Sprint 4 · ends in 3 days',
    )
  })

  it('should say when no sprint is running', () => {
    expect(projectWorkLine(null)).toBe('No sprint running')
  })
})
