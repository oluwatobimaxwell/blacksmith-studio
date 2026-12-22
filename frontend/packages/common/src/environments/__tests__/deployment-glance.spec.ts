import { describe, expect, it } from 'vitest'
import { deploymentGlance } from '../utils/deployment-glance'
import { deploymentLine } from '../utils/deployment-line'

const deployment = {
  commit_sha: 'abc1234def',
  branch: 'main',
  created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
  started_at: null,
  finished_at: null,
  trigger: 'manual',
  started_by: 'Ada',
} as never

describe('deploymentGlance', () => {
  it('should say only when and who, or only who in a list by day', () => {
    expect(deploymentGlance(deployment)).toBe('2 hours ago · by Ada')
    expect(deploymentGlance(deployment, false)).toBe('By Ada')
  })

  it('should leave the full line its commit and branch first', () => {
    expect(deploymentLine(deployment)).toBe('abc1234 on main · 2 hours ago · by Ada')
  })
})
