import { describe, expect, it } from 'vitest'
import type { DeployTarget } from '@blacksmith/api'
import { featureEnvironmentRows } from '../feature-environment-rows'
import { promotionLink, promotionPath } from '../promotion-path'

const deploy = (sha: string, at: string, branch = '') => ({
  commit_sha: sha,
  created_at: at,
  finished_at: at,
  branch,
  url: '',
})
const env = (
  name: string,
  kind: string,
  live: ReturnType<typeof deploy> | null,
  extra: Partial<DeployTarget> = {},
): DeployTarget =>
  ({ id: name, name, kind, branch: '', live, latest: live, runtime: { state: 'unknown' }, ...extra }) as never

describe('promotionPath', () => {
  it('should put staging before production', () => {
    expect(
      promotionPath([env('Production', 'production', null), env('Staging', 'staging', null)]).map((each) => each.name),
    ).toEqual(['Staging', 'Production'])
  })
})

describe('promotionLink', () => {
  const older = deploy('aaa', '2026-11-20T00:00:00Z')
  const newer = deploy('bbb', '2026-11-22T00:00:00Z')

  it('should say production is behind when staging serves a newer commit', () => {
    expect(promotionLink(env('Staging', 'staging', newer), env('Production', 'production', older))).toEqual({
      label: 'Production is behind',
      tone: 'warning',
    })
  })

  it('should say they are in step on the same commit, and compare nothing while one serves nothing', () => {
    expect(promotionLink(env('Staging', 'staging', older), env('Production', 'production', older)).tone).toBe('success')
    expect(promotionLink(env('Staging', 'staging', null), env('Production', 'production', older)).label).toBe(
      'Nothing to compare',
    )
  })
})

describe('featureEnvironmentRows', () => {
  it('should list only feature environments, newest first, named by the branch they deploy', () => {
    const rows = featureEnvironmentRows([
      env('Staging', 'staging', deploy('a', '2026-11-23T00:00:00Z')),
      env('Feature', 'feature', deploy('b', '2026-11-20T00:00:00Z', 'feat/old')),
      env('Feature', 'feature', deploy('c', '2026-11-22T00:00:00Z', 'feat/new'), { id: 'f2' }),
    ])
    expect(rows.map((row) => row.branch)).toEqual(['feat/new', 'feat/old'])
  })
})
