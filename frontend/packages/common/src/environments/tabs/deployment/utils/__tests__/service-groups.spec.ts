import { describe, expect, it } from 'vitest'
import { serviceGroups } from '../service-groups'

const copy = (name: string, service: string, state = 'running') =>
  ({ container: { name, service, state, health: null }, network: {} }) as never

describe('serviceGroups', () => {
  it('should put copies of a service together, in order, the worst standing for them', () => {
    const groups = serviceGroups([copy('api.1', 'api'), copy('web.1', 'web'), copy('api.2', 'api', 'exited')])
    expect(groups.map((group) => [group.key, group.copies.length])).toEqual([
      ['api', 2],
      ['web', 1],
    ])
    expect(groups[0]?.worst.container).toMatchObject({ name: 'api.2' })
  })
})
