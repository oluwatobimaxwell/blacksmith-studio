import { afterEach, describe, expect, it, vi } from 'vitest'
import { homeSectionGroups } from '../home-section-groups'
import { environmentsAtAGlance } from '../environments-at-a-glance'
import { homeSectionFacts } from '../home-section-facts'

describe('homeSectionGroups', () => {
  it('should group the sections in order, mark the open one, and carry what waits there', () => {
    const groups = homeSectionGroups('/w/projects/p', 'pull-requests', { 'pull-requests': { count: 3 } })

    expect(groups.map((group) => group.title)).toEqual([undefined, 'Work', 'Code', 'Insights'])
    const code = groups[2]?.links ?? []
    expect(code.map((link) => link.section)).toEqual(['pull-requests', 'environments'])
    expect(code[0]).toMatchObject({ to: '/w/projects/p?section=pull-requests', count: 3, isActive: true })
    expect(groups[0]?.links[0]).toMatchObject({ to: '/w/projects/p', count: 0, isActive: false })
  })
})

const env = (name: string, over: object = {}) =>
  ({
    id: name,
    name,
    kind: name === 'Production' ? 'production' : 'staging',
    latest: null,
    live: { state: 'succeeded' },
    runtime: { state: 'running' },
    needs_redeploy: false,
    ...over,
  }) as never

describe('environmentsAtAGlance', () => {
  it('should name the worst environment and how many more are in trouble, or say all are live', () => {
    expect(environmentsAtAGlance([env('Production'), env('Staging')])).toEqual({ line: 'All live', dot: 'success' })
    expect(
      environmentsAtAGlance([
        env('Production', { live: null }),
        env('Staging', { runtime: { state: 'degraded', detail: '' } }),
      ]),
    ).toEqual({
      line: 'Production not deployed, 1 more',
      dot: 'warning',
    })
  })
})

describe('homeSectionFacts', () => {
  afterEach(() => vi.useRealTimers())

  it('should give the health on Overview, the sprint with its day and status, and the pull requests ready to merge', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-24T12:00:00'))
    const facts = homeSectionFacts({
      health: { score: 72, tone: 'warning', label: 'Needs attention' },
      needs: [{}, {}] as never,
      sprint: {
        name: 'Sprint 4',
        status: 'active',
        is_overdue: false,
        health: 'on_track',
        start_date: '2026-11-16',
        end_date: '2026-11-30',
        task_counts: { total: 16, cancelled: 0, completed: 14 },
      } as never,
      pullRequests: [{ state: 'approved' }, { state: 'review' }] as never,
      environments: [],
    })

    expect(facts.overview).toEqual({ meta: '2 wait on you', hint: { dot: 'warning', label: '72' } })
    expect(facts.sprint).toEqual({
      meta: 'Sprint 4 · Day 9 of 15 · 14 of 16 done',
      hint: { dot: 'success', label: 'On track' },
    })
    expect(facts['pull-requests']).toEqual({ count: 2, hint: { dot: 'success', label: '1 ready' } })
  })
})
