import { describe, expect, it } from 'vitest'
import type { DeployTarget } from '@blacksmith/api'
import { removalEffects } from '../utils/removal-effects'

const NO_SERVERS: DeployTarget['removal'] = { servers: [], removes_servers: false }
const env = (id: string, name: string, kind: DeployTarget['kind'], removal = NO_SERVERS) =>
  ({
    id,
    name,
    kind,
    branch: '',
    infrastructure: null,
    overrides: {},
    needs_redeploy: false,
    removal,
    created_at: '',
  }) as unknown as DeployTarget

describe('removalEffects', () => {
  const live = env('1', 'Production', 'production')
  const spare = env('2', 'Production 2', 'production')
  const demo = env('3', 'Demo', 'other')

  it("should say the project's deploys of its type move to the next oldest of it", () => {
    expect(removalEffects([live, spare, demo], live).deploys).toBe(
      "The project's production deploys go to Production 2 once it is gone.",
    )
  })

  it('should say they go nowhere when it is the only one of its type', () => {
    expect(removalEffects([live, demo], live).deploys).toContain('go nowhere once it is gone')
  })

  it('should say nothing of deploys for one they do not go to', () => {
    expect(removalEffects([live, spare, demo], spare).deploys).toBeNull()
  })

  it('should take its servers when they are its alone', () => {
    const own = env('4', 'Live', 'staging', { servers: ['Box 1'], removes_servers: true })

    expect(removalEffects([own], own).goes.at(-1)).toContain('Its server, Box 1, taken off the workspace')
    expect(removalEffects([own], own).stays).toEqual([])
  })

  it('should say the servers stay when another environment deploys to them', () => {
    const shared = env('5', 'Live', 'staging', { servers: ['Box 1', 'Box 2'], removes_servers: false })

    expect(removalEffects([shared], shared).stays).toEqual([
      'The infrastructure it deploys to, and its servers',
      'What runs on them now, until it is deployed again',
    ])
  })

  it('should ask for each of what goes, and where its deploys go, to be ticked', () => {
    expect(removalEffects([live, spare], live).toConfirm).toHaveLength(4)
    expect(removalEffects([live, spare], spare).toConfirm).toHaveLength(3)
  })
})
