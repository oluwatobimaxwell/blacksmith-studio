import { describe, expect, it } from 'vitest'
import type { DeploySetup, DeployTarget } from '@blacksmith/api'
import { environmentReadiness } from '../utils/environment-readiness'

const setup = {
  infrastructures: [{ id: 'box', main: 'm1', nodes: [{ id: 'm1', state: 'online' }] }],
} as unknown as DeploySetup

describe('environmentReadiness', () => {
  it('should ask for servers before the first deploy', () => {
    const checks = environmentReadiness({ infrastructure: null } as unknown as DeployTarget, setup)
    expect(checks.map((each) => each.isMet)).toEqual([false, false, false])
  })

  it("should take its server's state, and never ask for web services, which a project may not have", () => {
    expect(
      environmentReadiness({ infrastructure: 'box' } as unknown as DeployTarget, setup).map((each) => [
        each.label,
        each.isMet,
      ]),
    ).toEqual([
      ['Somewhere to deploy', true],
      ['The server is online', true],
      ['Open on ports 80 and 443', false],
    ])
  })
})
