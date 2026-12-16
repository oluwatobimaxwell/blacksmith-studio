import { describe, expect, it } from 'vitest'
import type { DeployFigures, Deployment } from '@blacksmith/api'
import { serviceKind } from '../tabs/deployment/utils/service-kind'
import { metricTrend } from '../tabs/overview/utils/metric-trend'
import { deliveryMetrics } from '../tabs/overview/utils/delivery-metrics'
import { deployStatus } from '../tabs/overview/utils/deploy-status'
import { DELIVERY_BANDS } from '../tabs/overview/utils/delivery-bands'

const NOW = Date.parse('2026-11-20T12:00:00Z')
const deploy = (id: string, daysAgo: number, state: string, minutes = 2) => {
  const created = NOW - daysAgo * 86_400_000
  return {
    id,
    state,
    commit_sha: `${id}0000000`,
    commit_message: `Ship ${id}`,
    error: state === 'failed' ? 'Migrate step failed' : '',
    created_at: new Date(created).toISOString(),
    finished_at: state === 'running' ? null : new Date(created + minutes * 60_000).toISOString(),
  } as Deployment
}

describe('deliveryMetrics', () => {
  const figures = (over: Partial<DeployFigures> = {}): DeployFigures => ({
    deploys: 3,
    per_week: 0.7,
    finished: 3,
    failed: 1,
    failure_rate: 33,
    go_live_median_seconds: 180,
    go_live_p90_seconds: 240,
    restore_median_seconds: 600,
    restores: 1,
    is_down: false,
    ...over,
  })

  it('should word the figures the server worked out, over the period named', () => {
    const [frequency, failure, lead, restore] = deliveryMetrics(
      figures(),
      figures({ deploys: 2 }),
      'in the last 30 days',
    )

    expect([frequency?.value, frequency?.note, frequency?.trend?.text]).toEqual([
      '0.7 / week',
      '3 deploys in the last 30 days',
      '+50%',
    ])
    expect([failure?.value, failure?.note]).toEqual(['33%', '1 of 3 deploys failed'])
    expect([lead?.value, lead?.note]).toEqual(['3 min', 'Median · 90% within 4 min'])
    expect(restore?.note).toBe('Median across 1 failure')
  })

  it('should say it is down now while its newest deploy failed and none followed', () => {
    const restore = deliveryMetrics(
      figures({ restore_median_seconds: null, restores: 0, is_down: true }),
      undefined,
      'in this period',
    )[3]

    expect([restore?.value, restore?.note, restore?.trend]).toEqual([
      'Down now',
      'The latest deploy has not been fixed yet',
      null,
    ])
  })
})

describe('deployStatus', () => {
  it('should say a failed deploy left the one before still serving', () => {
    const status = deployStatus(deploy('d2', 2, 'succeeded'), deploy('d3', 1, 'failed'), 'Staging')

    expect(status.tone).toBe('failed')
    expect(status.headline).toBe('The latest deploy failed. Staging still serves the one before.')
    expect(status.shown.id).toBe('d2')
  })

  it('should name the environment it is about', () => {
    expect(deployStatus(deploy('d1', 1, 'succeeded'), deploy('d1', 1, 'succeeded'), 'Production').headline).toBe(
      'Production is live',
    )
  })
})

describe('metricTrend', () => {
  it('should judge a change by which way is better', () => {
    expect(metricTrend(12, 10, 'up')).toEqual({ text: '+20%', tone: 'good' })
    expect(metricTrend(20, 30, 'down', 'points')).toEqual({ text: '−10 pts', tone: 'good' })
  })
})

describe('serviceKind', () => {
  it('should tell a service kind from its name first, then its image', () => {
    expect(serviceKind({ image: 'postgres:16', service: 'main', name: 'main-1' }).label).toBe('Database')
    expect(serviceKind({ image: 'ghcr.io/acme/app:1', service: 'worker', name: 'worker-1' }).label).toBe('Worker')
    expect(serviceKind({ image: '', service: 'migrate', name: 'migrate-1' }).label).toBe('Job')
    expect(serviceKind({ image: '', service: 'thing', name: 'thing-1' }).label).toBe('Service')
  })
})

describe('DELIVERY_BANDS', () => {
  it('should mark each figure against the bands teams measure themselves by, and nothing with nothing to judge', () => {
    expect([
      DELIVERY_BANDS.frequency(2, 8),
      DELIVERY_BANDS.frequency(0.5, 2),
      DELIVERY_BANDS.frequency(0.1, 1),
      DELIVERY_BANDS.frequency(0, 0),
    ]).toEqual(['success', 'warning', 'danger', undefined])
    expect([
      DELIVERY_BANDS.failure(10),
      DELIVERY_BANDS.failure(25),
      DELIVERY_BANDS.failure(50),
      DELIVERY_BANDS.failure(null),
    ]).toEqual(['success', 'warning', 'danger', undefined])
    expect([DELIVERY_BANDS.goLive(31), DELIVERY_BANDS.goLive(1800), DELIVERY_BANDS.goLive(7200)]).toEqual([
      'success',
      'warning',
      'danger',
    ])
    expect([
      DELIVERY_BANDS.restore(323, false),
      DELIVERY_BANDS.restore(7200, false),
      DELIVERY_BANDS.restore(null, true),
    ]).toEqual(['success', 'warning', 'danger'])
  })
})
