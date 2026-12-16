import { describe, expect, it } from 'vitest'
import type { Deployment } from '@blacksmith/api'
import { deployActivity } from '../tabs/deployments/utils/deploy-activity'
import { deploymentsSummary } from '../tabs/deployments/utils/deployments-summary'

const NOW = new Date('2026-11-24T12:00:00')
const deploy = (state: string, created: string, seconds: number | null = 60): Deployment =>
  ({
    state,
    created_at: created,
    finished_at: seconds === null ? null : new Date(Date.parse(created) + seconds * 1000).toISOString(),
  }) as unknown as Deployment

describe('deploymentsSummary', () => {
  it('should count the deploys, how they ended, and how long half the live ones took', () => {
    expect(
      deploymentsSummary([
        deploy('succeeded', '2026-11-24T09:00:00', 60),
        deploy('succeeded', '2026-11-23T09:00:00', 120),
        deploy('failed', '2026-11-22T09:00:00'),
      ]),
    ).toEqual({ title: '3 deploys', line: '2 went live · 1 failed · half went live within 1 min' })
  })
})

describe('deployActivity', () => {
  it('should give a bar a day, today last, split by how its deploys ended', () => {
    const days = deployActivity(
      [
        deploy('succeeded', '2026-11-24T09:00:00'),
        deploy('failed', '2026-11-24T10:00:00'),
        deploy('running', '2026-11-23T10:00:00', null),
      ],
      3,
      NOW,
    )

    expect(days.map(({ live, failed, other }) => [live, failed, other])).toEqual([
      [0, 0, 0],
      [0, 0, 1],
      [1, 1, 0],
    ])
  })
})
