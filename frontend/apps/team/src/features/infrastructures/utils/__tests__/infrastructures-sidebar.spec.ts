import { describe, expect, it } from 'vitest'
import { environmentSectionGroups } from '../infrastructures-sidebar'
import { sectionHint } from '../section-hint'
import { sectionMeta } from '../section-meta'

const ENVIRONMENT = { latest: null, needs_redeploy: false, branch: 'main' } as never

describe('environmentSectionGroups', () => {
  it('should list what it does, then how it is set up, the open page marked', () => {
    const { groups } = environmentSectionGroups('/infrastructures/env-1', 'variables', ENVIRONMENT, (href) => href)

    expect(groups.map((group) => [group.title, group.links.map((link) => link.label)])).toEqual([
      ['Activity', ['Overview', 'Deployments']],
      ['Configure', ['Variables', 'Settings']],
    ])
    expect(groups[1]?.links[0]).toMatchObject({ to: '/infrastructures/env-1/variables', isActive: true })
  })
})

describe('sectionHint', () => {
  it('should mark a deploy under way on Deployments and a change waiting to go out on Overview', () => {
    expect(sectionHint('deployments', { latest: { state: 'running' }, needs_redeploy: false } as never)).toMatchObject({
      label: 'Deploying',
      pulse: true,
    })
    expect(sectionHint('overview', { latest: null, needs_redeploy: true } as never)).toMatchObject({
      label: 'Redeploy',
      dot: 'warning',
    })
    expect(sectionHint('variables', { latest: { state: 'running' }, needs_redeploy: true } as never)).toBeNull()
  })
})

describe('sectionMeta', () => {
  it('should give Deployments its newest deploy, or none yet, and Settings the branch it deploys', () => {
    expect(
      sectionMeta('deployments', {
        latest: { commit_sha: '8a55539abc', created_at: new Date().toISOString() },
        branch: 'main',
      } as never),
    ).toBe('8a55539 · just now')
    expect(sectionMeta('deployments', { latest: null, branch: 'main' } as never)).toBe('None yet')
    expect(sectionMeta('settings', { latest: null, branch: 'main' } as never)).toBe('Deploys main')
    expect(sectionMeta('variables', { latest: null, branch: 'main' } as never)).toBeUndefined()
  })

  it('should mark a failed newest deploy on Deployments in red', () => {
    expect(sectionHint('deployments', { latest: { state: 'failed' }, needs_redeploy: false } as never)).toEqual({
      label: 'Failed',
      dot: 'danger',
    })
  })
})
