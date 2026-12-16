import { describe, expect, it } from 'vitest'
import type { Sprint, Task, Teammate } from '@blacksmith/api'
import type { SprintBurnup } from '@/shared/utils'
import { metricDelta } from '../metric-delta'
import { previousWindow } from '@blacksmith/common'
import { sprintVerdict } from '../sprint-verdict'
import { teamAtWork } from '../team-at-work'
import { deliverySummary } from '../delivery-summary'
import { formatDuration } from '../project-metrics'
import { environmentNeeds } from '../environment-needs'
import { environmentTile, mainEnvironments } from '../environment-tile'
import { environmentTone } from '../environment-tone'
import { openPullRequests, pullRequestGroups } from '../open-pull-requests'
import { productionDeploys } from '../production-deploys'
import { needsYou } from '../needs-you'
import { teamGroups } from '../team-groups'

const task = (over: Partial<Task>): Task =>
  ({
    id: 't',
    code: 'PAY-1',
    title: 'A task',
    status: 'todo',
    created_at: '2026-11-10T09:00:00Z',
    updated_at: '2026-11-10T09:00:00Z',
    ...over,
  }) as Task

const sprint = (over: Partial<Sprint> = {}): Sprint =>
  ({
    id: 's5',
    code: 'S05',
    name: 'Payments',
    goal: 'Take payments',
    status: 'active',
    start_date: '2026-11-17',
    end_date: '2026-11-28',
    task_counts: {
      total: 22,
      draft: 0,
      todo: 1,
      in_progress: 3,
      in_review: 3,
      walkthrough: 0,
      qa: 0,
      design_review: 0,
      blocked: 1,
      completed: 14,
      cancelled: 0,
    },
    ...over,
  }) as Sprint

const burnup = (done: (number | null)[], ideal: number[], scope = 22): SprintBurnup => ({
  days: done.map((_, i) => `d${i}`),
  done,
  ideal,
  scope,
})

describe('sprintVerdict', () => {
  const now = new Date('2026-11-25T12:00:00Z')

  it('should call a sprint ahead of an even pace on track', () => {
    const verdict = sprintVerdict(sprint(), [], burnup([0, 4, 9, 14, null], [0, 5, 9, 13, 22]), now)

    expect(verdict.label).toBe('On track')
    expect(verdict.headline).toBe('14 of 22 tasks done, with 3 days to go.')
    expect(verdict.reasons[0]).toEqual({ label: '1 task ahead of an even pace', tone: 'success' })
  })

  it('should call a sprint at risk when a task has been blocked for days, and name it', () => {
    const blocked = task({ code: 'PAY-9', status: 'blocked', updated_at: '2026-11-22T09:00:00Z' })

    const verdict = sprintVerdict(sprint(), [blocked], burnup([0, 5, 9, 13, null], [0, 5, 9, 13, 22]), now)

    expect(verdict.label).toBe('At risk')
    expect(verdict.reasons.map((reason) => reason.label)).toContain('PAY-9 blocked for 3 days')
  })

  it('should call a sprint well behind its pace behind', () => {
    expect(sprintVerdict(sprint(), [], burnup([0, 1, 2, 5, null], [0, 5, 9, 13, 22]), now).label).toBe('Behind')
  })

  it('should count the work added since the sprint began', () => {
    const late = task({ created_at: '2026-11-20T09:00:00Z' })

    const verdict = sprintVerdict(sprint(), [late], burnup([0, 5, 9, 13, null], [0, 5, 9, 13, 22]), now)

    expect(verdict.reasons.map((reason) => reason.label)).toContain('1 task added since the start')
  })
})

describe('metricDelta', () => {
  it('should judge a rise good or bad by which way is better', () => {
    expect(metricDelta(44, 40, { better: 'up', as: 'percent' })).toEqual({ text: '+10%', tone: 'good' })
    expect(metricDelta(30, 20, { better: 'down', as: 'raw', format: (hours) => `${hours}h` })).toEqual({
      text: '+10h',
      tone: 'bad',
    })
  })

  it('should say nothing with nothing to compare against', () => {
    expect(metricDelta(4, null, { better: 'up', as: 'percent' })).toBeNull()
    expect(metricDelta(4, 0, { better: 'up', as: 'percent' })).toBeNull()
  })
})

describe('previousWindow', () => {
  it('should be the window of the same length just before', () => {
    expect(previousWindow('2026-11-01', '2026-11-30')).toEqual({ dateFrom: '2026-10-02', dateTo: '2026-10-31' })
  })
})

describe('teamAtWork', () => {
  const mate = (n: number, slug: string): Teammate =>
    ({
      id: `m${n}`,
      name: `Mate ${n}`,
      role: 'Engineer',
      avatar_url: '',
      initials: 'M',
      is_you: false,
      kind: 'agent',
      slug,
      user_id: null,
    }) as unknown as Teammate

  it('should show every agent as one row, saying what it is writing', () => {
    const mates = Array.from({ length: 7 }, (_, n) => mate(n, `agent-${n}`))
    const runs = [
      { agentSlug: 'agent-6', taskCode: 'PAY-1', taskTitle: 'Receipts', state: 'running', since: null },
    ] as never
    const rows = teamAtWork(mates, runs, [])

    expect(rows).toHaveLength(1)
    expect(rows[0]?.doing).toBe('Writing PAY-1 Receipts')
  })
})

describe('environmentTile', () => {
  const deploy = (state: string, sha: string) =>
    ({
      id: sha,
      state,
      commit_sha: sha,
      commit_message: `Ship ${sha}`,
      created_at: '2026-11-19T09:00:00Z',
      finished_at: '2026-11-19T09:05:00Z',
    }) as never
  const environment = (over: object) =>
    ({
      id: 'env-1',
      kind: 'production',
      infrastructure: 'inf-1',
      runtime: { state: 'running', detail: '' },
      needs_redeploy: false,
      deploy_refusal: '',
      ...over,
    }) as never

  it('should say what it serves and that a newer deploy failed', () => {
    const tile = environmentTile(
      environment({ live: deploy('succeeded', 'aaaaaaa1'), latest: deploy('failed', 'bbbbbbb2') }),
      '/infrastructures',
    )

    expect(tile.serving).toBe('Ship aaaaaaa1')
    expect(tile.health.notices.map((notice) => notice.text)).toEqual([
      'Newest deploy failed, still serving the last good one',
    ])
    expect(tile.href).toBe('/infrastructures/env-1/deployments/bbbbbbb2')
  })

  it('should say where it runs and how many of its servers are offline', () => {
    const tile = environmentTile(
      environment({ live: null, latest: null, servers: { infrastructure: 'Main', total: 3, online: 2 } }),
      '/infrastructures',
    )

    expect(tile.servers).toEqual({ text: 'Main · 3 servers, 1 offline', isShort: true })
  })

  it('should keep the order the server lists them in, leaving out feature environments', () => {
    const env = (id: string, kind: string) => ({ id, kind }) as never
    const main = mainEnvironments([env('p', 'production'), env('s', 'staging'), env('f', 'feature')])

    expect(main.map((each: { id: string }) => each.id)).toEqual(['p', 's'])
  })
})

describe('environmentNeeds', () => {
  const environment = (over: object) =>
    ({
      id: 'env-1',
      name: 'Production',
      kind: 'production',
      infrastructure: 'inf-1',
      latest: null,
      live: { id: 'd1', state: 'succeeded' },
      runtime: { state: 'running', detail: '' },
      needs_redeploy: false,
      deploy_refusal: '',
      ...over,
    }) as never

  it('should list what its server going offline does, opening its overview', () => {
    const [need] = environmentNeeds(
      [environment({ runtime: { state: 'down', detail: 'Its server, Box, is offline.' } })],
      false,
      '/infrastructures',
    )

    expect(need).toMatchObject({
      title: 'It is down',
      why: 'Its server, Box, is offline.',
      href: '/infrastructures/env-1/overview',
    })
  })

  it('should ask only those who manage the project to redeploy', () => {
    const waiting = environment({ needs_redeploy: true })

    expect(environmentNeeds([waiting], false, '/infrastructures')).toEqual([])
    expect(environmentNeeds([waiting], true, '/infrastructures').map((need) => need.action)).toEqual(['Redeploy'])
  })

  it('should mark an environment serving nothing as an outage, and one still serving as a warning', () => {
    const down = environment({ runtime: { state: 'down', detail: '' } })
    const waiting = environment({ id: 'env-2', needs_redeploy: true })

    expect(environmentNeeds([down, waiting], true, '/infrastructures').map((need) => need.kind)).toEqual([
      'outage',
      'environment',
    ])
  })
})

describe('teamGroups', () => {
  const row = (name: string, activity: string, isYou = false) => ({ id: name, name, activity, isYou }) as never

  it('should keep the reader and those with something on, and fold the idle into one line naming the first two', () => {
    const groups = teamGroups([
      row('You', 'idle', true),
      row('Ada', 'working'),
      row('Maya', 'idle'),
      row('Lars', 'idle'),
      row('Tunde', 'idle'),
    ])

    expect(groups.shown.map((each) => each.name)).toEqual(['You', 'Ada'])
    expect(groups.idleLine).toBe('Maya, Lars and 1 more are free right now')
    expect(teamGroups([row('Maya', 'idle')]).idleLine).toBe('Maya is free right now')
  })
})

describe('productionDeploys', () => {
  const figures = {
    deploys: 4,
    per_week: 1,
    finished: 4,
    failed: 0,
    failure_rate: 0,
    go_live_median_seconds: 120,
    go_live_p90_seconds: 120,
    restore_median_seconds: null,
    restores: 0,
    is_down: false,
  }

  it('should word the deploys of production over the window by its name', () => {
    const production = productionDeploys({ deploys: { environment: 'Live', figures } } as never, undefined)

    expect(production?.environment).toBe('Live')
    expect(production?.metrics.map((metric) => metric.note)).toContain('No failures in this period')
  })

  it('should be none for a project with no production', () => {
    expect(productionDeploys({ deploys: null } as never, undefined)).toBeNull()
  })
})

describe('openPullRequests', () => {
  it('should give each the feature environment of its branch', () => {
    const pr = task({
      id: 't1',
      github_pr_number: 7,
      pull_request_status: 'open',
      github_branch: 'feat/pay',
    } as Partial<Task>)
    const branch = {
      kind: 'feature',
      branch: 'feat/pay',
      latest: null,
      live: { id: 'd1', state: 'succeeded', url: 'https://pay.example.dev' },
      runtime: { state: 'running', detail: '' },
    }

    const [open] = openPullRequests([pr], [branch as never])

    expect(open?.environment).toEqual({
      status: expect.objectContaining({ label: 'Live' }),
      url: 'https://pay.example.dev',
    })
  })
})

describe('deliverySummary', () => {
  const dashboard = (shipped: number, median: number | null) =>
    ({
      delivery: { tasks_shipped: shipped },
      code: { prs_merged: 1, review_outcomes: { approved: 3, changes_requested: 1, pending_or_incomplete: 0 } },
      flow: { cycle_time: { median_hours: median, sample_size: median == null ? 0 : 4 } },
    }) as never

  it('should say what shipped, then against the period before, how fast, and how reviews went', () => {
    expect(deliverySummary(dashboard(14, 30), dashboard(11, 40))).toEqual({
      title: '14 tasks shipped',
      line:
        '3 more than the period before. Half were done within ' +
        formatDuration(30) +
        '. 75% of reviews passed first time.',
    })
  })

  it('should say what was planned and opened when nothing shipped', () => {
    const empty = {
      delivery: { tasks_shipped: 0, tasks_planned: 2 },
      code: {
        prs_merged: 0,
        prs_opened: 1,
        review_outcomes: { approved: 0, changes_requested: 0, pending_or_incomplete: 0 },
      },
      flow: { cycle_time: { median_hours: null, sample_size: 0 } },
    } as never
    expect(deliverySummary(empty, undefined)).toEqual({
      title: 'Nothing shipped in this window yet',
      line: '2 tasks planned, 1 pull request opened.',
    })
  })
})

describe('needsYou', () => {
  it("should list the reader's own open tasks after what is urgent, each once", () => {
    const needs = needsYou({
      tasks: [
        task({ id: 'a', code: 'PAY-1', status: 'in_progress', assignee_user: 7 }),
        task({ id: 'b', code: 'PAY-2', status: 'blocked', assignee_user: 7 }),
        task({ id: 'c', code: 'PAY-3', status: 'done', assignee_user: 7 }),
        task({ id: 'd', code: 'PAY-4', status: 'todo', assignee_user: 9 }),
      ],
      environments: [],
      currentUserId: 7,
      canManage: false,
      taskHref: (each) => `/tasks/${each.id}`,
      infrastructuresHref: '/infra',
      securityHref: '/security',
    })

    expect(needs.map((need) => [need.code, need.kind])).toEqual([
      ['PAY-2', 'blocked'],
      ['PAY-1', 'task'],
    ])
    expect(needs[1]?.why).toBe('In progress, and yours.')
  })

  it('should count every open threat, near the top while any is critical or high and lower when only medium or low', () => {
    const base = {
      tasks: [],
      environments: [],
      currentUserId: 7,
      canManage: false,
      taskHref: () => '',
      infrastructuresHref: '/infra',
      securityHref: '/security',
    }

    const [urgent] = needsYou({ ...base, threats: { critical: 1, high: 2, medium: 5, low: 0 } })
    const [minor] = needsYou({ ...base, threats: { critical: 0, high: 0, medium: 5, low: 3 } })
    const clear = needsYou({ ...base, threats: { critical: 0, high: 0, medium: 0, low: 0 } })

    expect(urgent).toMatchObject({
      kind: 'security',
      title: '8 threats open',
      why: '1 critical, 2 high, and 5 medium since the last scan.',
      href: '/security',
    })
    expect(minor).toMatchObject({
      kind: 'security_minor',
      title: '8 threats open',
      why: '5 medium and 3 low since the last scan.',
    })
    expect(clear).toEqual([])
  })
})

describe('pullRequestGroups', () => {
  const pr = (id: string, state: 'approved' | 'changes' | 'review' | 'draft') => ({
    task: task({ id }),
    number: 1,
    url: '',
    state,
    environment: null,
  })

  it('should group by how the review stands, ready to merge first, leaving empty groups out', () => {
    const groups = pullRequestGroups([pr('a', 'review'), pr('b', 'approved'), pr('c', 'review')])

    expect(groups.map((group) => [group.state, group.pullRequests.map((each) => each.task.id)])).toEqual([
      ['approved', ['b']],
      ['review', ['a', 'c']],
    ])
  })
})

describe('environmentTone', () => {
  it('should colour the badge by state, and the edge only for trouble', () => {
    expect(environmentTone('danger')).toEqual({ badge: 'danger', edge: 'danger.line', hoverEdge: 'danger.line' })
    expect(environmentTone('warning')).toEqual({ badge: 'warning', edge: 'warning.line', hoverEdge: 'warning.line' })
    expect(environmentTone('success')).toEqual({ badge: 'success', edge: 'border.subtle', hoverEdge: 'border' })
    expect(environmentTone('working')).toMatchObject({ badge: 'primary', edge: 'border.subtle' })
    expect(environmentTone(null)).toMatchObject({ badge: 'neutral', edge: 'border.subtle' })
  })
})
