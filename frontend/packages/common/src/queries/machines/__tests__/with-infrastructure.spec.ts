import { describe, expect, it } from 'vitest'
import type { Infrastructure, Machine } from '@blacksmith/api'
import { withInfrastructureEvent, withMachinesEvent } from '../with-infrastructure'

const machine = (id: string, state: Machine['state'], infrastructure = 'i1') =>
  ({ id, state, infrastructure }) as Machine
const infrastructure = (id: string, nodes: Machine[]) => ({ id, nodes }) as Infrastructure

describe('withInfrastructureEvent and withMachinesEvent', () => {
  const infrastructures = [
    infrastructure('i1', [machine('m1', 'online'), machine('m2', 'online')]),
    infrastructure('i2', []),
  ]
  const machines = [machine('m1', 'online'), machine('m2', 'online')]

  it('should put a server that reported in its place in both lists', () => {
    const event = { action: 'node', machine: machine('m2', 'offline') } as const

    expect(withInfrastructureEvent(infrastructures, event)?.[0]?.nodes.map((each) => each.state)).toEqual([
      'online',
      'offline',
    ])
    expect(withMachinesEvent(machines, event)?.map((each) => each.state)).toEqual(['online', 'offline'])
  })

  it('should put a changed infrastructure and its servers in their places, and leave one not held yet to a whole read', () => {
    const changed = infrastructure('i1', [machine('m1', 'offline')])

    expect(withInfrastructureEvent(infrastructures, { action: 'changed', infrastructure: changed })?.[0]).toBe(changed)
    expect(withMachinesEvent(machines, { action: 'changed', infrastructure: changed })?.[0]?.state).toBe('offline')
    expect(
      withInfrastructureEvent(infrastructures, { action: 'node', machine: machine('m9', 'online', 'i9') }),
    ).toBeNull()
    expect(withMachinesEvent(machines, { action: 'node', machine: machine('m9', 'online') })).toBeNull()
  })
})
