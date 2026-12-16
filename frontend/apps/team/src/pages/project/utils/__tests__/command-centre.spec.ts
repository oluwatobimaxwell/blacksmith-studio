import { describe, expect, it } from 'vitest'
import { projectHealth } from '../project-health'
import { projectHeadline } from '../project-headline'
import { sprintDay } from '../sprint-day'
import { sprintPace } from '@/shared/utils'
import { liveRail } from '../live-rail'
import { stageTotals } from '../stage-totals'
import type { NeedItem } from '../need-item'

const need = (kind: NeedItem['kind'], code = 'X'): NeedItem => ({
  key: `${kind}-${code}`,
  kind,
  code,
  title: '',
  why: '',
  action: '',
  href: '',
})
const burnup = { days: ['d1', 'd2', 'd3', 'd4'], done: [0, 1, null, null], ideal: [1, 2, 3, 4], scope: 4 }
const verdict = (tone: 'success' | 'warning' | 'danger', label: 'On track' | 'At risk' | 'Behind') => ({
  label,
  tone,
  headline: '',
  reasons: [],
})

describe('projectHealth', () => {
  const env = (kind: string, over: object = {}) =>
    ({
      kind,
      latest: null,
      live: { state: 'succeeded' },
      runtime: { state: 'running' },
      needs_redeploy: false,
      ...over,
    }) as never

  it('should take what each trouble costs from 100, and name the band it lands in', () => {
    expect(projectHealth([], verdict('success', 'On track'), [env('production')])).toEqual({
      score: 100,
      tone: 'success',
      label: 'Healthy',
    })
    expect(projectHealth([need('blocked')], verdict('warning', 'At risk'), [env('production')])).toMatchObject({
      score: 77,
      tone: 'warning',
    })
  })

  it('should cost a production never deployed and a degraded staging, whether or not anyone is asked to act', () => {
    const notDeployed = env('production', { live: null, latest: null })
    const degraded = env('staging', { runtime: { state: 'degraded', detail: '' } })

    expect(projectHealth([], verdict('success', 'On track'), [notDeployed, degraded])).toMatchObject({
      score: 72,
      tone: 'warning',
      label: 'Needs attention',
    })
  })

  it('should call a production that is down critical once the sprint is behind too', () => {
    const down = env('production', { runtime: { state: 'down', detail: '' } })

    expect(projectHealth([], verdict('danger', 'Behind'), [down])).toMatchObject({ score: 40, tone: 'danger' })
  })

  it('should cost open security threats by severity, low ones nothing, and no more than 35 in all', () => {
    const onTrack = verdict('success', 'On track')

    expect(projectHealth([], onTrack, [env('production')], { critical: 1, high: 2, medium: 3, low: 40 })).toMatchObject(
      { score: 79, tone: 'warning' },
    )
    expect(
      projectHealth([], onTrack, [env('production')], { critical: 1, high: 8, medium: 30, low: 11 }),
    ).toMatchObject({ score: 65 })
    expect(projectHealth([], onTrack, [env('production')], { critical: 0, high: 0, medium: 0, low: 50 })).toMatchObject(
      { score: 100 },
    )
  })
})

describe('projectHeadline', () => {
  const down = (name: string) =>
    ({
      id: name,
      name,
      kind: 'production',
      runtime: { state: 'down', detail: '' },
      live: { id: 'd' },
      latest: null,
    }) as never

  it("should say what is down first, then the sprint, the pull requests and the tickets that are the reader's", () => {
    const parts = projectHeadline({
      environments: [down('Production'), down('Staging')],
      sprint: { number: 3 } as never,
      verdict: verdict('success', 'On track'),
      sprintDay: 'day 2 of 10',
      pullRequests: [{ state: 'review' } as never],
      needs: [need('task', 'A'), need('task', 'B')],
    })

    expect(parts.map((part) => [part.text, part.tone])).toEqual([
      ['Production and Staging are down', 'danger'],
      ['Sprint 3 on track, day 2 of 10', 'success'],
      ['1 pull request in review', undefined],
      ['2 tickets yours', undefined],
    ])
  })

  it('should say the critical and high threats open in red after what is down, else the rest in amber', () => {
    const base = { environments: [], sprint: null, verdict: null, sprintDay: '', pullRequests: [], needs: [] }

    expect(projectHeadline({ ...base, threats: { critical: 2, high: 17, medium: 30, low: 4 } })[0]).toEqual({
      key: 'security',
      text: '2 critical and 17 high threats open',
      tone: 'danger',
    })
    expect(projectHeadline({ ...base, threats: { critical: 0, high: 0, medium: 1, low: 0 } })[0]).toEqual({
      key: 'security',
      text: '1 medium threat open',
      tone: 'warning',
    })
    expect(
      projectHeadline({ ...base, threats: { critical: 0, high: 0, medium: 0, low: 0 } }).map((part) => part.key),
    ).not.toContain('security')
  })
})

describe('sprint pace', () => {
  it('should say where the sprint is in its days and its work', () => {
    expect(sprintDay(burnup)).toBe('day 2 of 4')
    expect(sprintPace(burnup)).toEqual({ time: 0.5, done: 0.25 })
    expect(sprintDay(null)).toBe('')
  })
})

describe('liveRail', () => {
  it("should mix the sprint's moves with each environment's newest deploy, newest first", () => {
    const group = {
      latest: {
        id: 'e1',
        action: 'sprint_started',
        created_at: '2026-11-20T10:00:00Z',
        actor: { id: 'u', name: 'Ada' },
      },
      events: [],
    }
    const environment = {
      name: 'Staging',
      latest: { id: 'd1', state: 'failed', created_at: '2026-11-21T10:00:00Z', finished_at: null },
    } as never

    expect(liveRail([group] as never, [environment]).map((item) => [item.actor, item.text, item.tone])).toEqual([
      ['', 'Staging deploy failed', 'danger'],
      ['Ada', 'started the sprint', 'primary'],
    ])
  })
})

describe('stageTotals', () => {
  it('should count what is done of everything', () => {
    expect(
      stageTotals([
        { id: 'todo', value: 3 },
        { id: 'done', value: 1 },
      ] as never),
    ).toEqual({ done: 1, total: 4 })
  })
})
