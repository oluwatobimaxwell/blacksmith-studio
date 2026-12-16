import { describe, expect, it } from 'vitest'
import type { Machine, MachineChoice } from '@blacksmith/api'
import { serverTiles } from '../utils/server-tiles'

const machine = (state: string, extra: Partial<Machine> = {}) =>
  ({
    id: 'm1',
    name: 'Box',
    state,
    role: 'manager',
    swarm_error: '',
    public_ip: '93.184.216.34',
    last_seen_at: null,
    facts: {},
    usage: {},
    shares: { cpu: null, memory: null, disk: null },
    ...extra,
  }) as unknown as Machine

describe('serverTiles', () => {
  it("should show an online server's address, opened from its full record", () => {
    const [tile] = serverTiles({ nodes: [machine('online')] }, null)
    expect(tile?.machine?.id).toBe('m1')
    expect(tile?.line).toBe('93.184.216.34')
  })

  it('should say a server is waiting to connect', () => {
    expect(serverTiles({ nodes: [machine('waiting')] }, null)[0]?.line).toBe('Waiting to connect')
  })

  it("should list the setup's servers for others, closed and without meters", () => {
    const node = {
      id: 'm2',
      name: 'Spare',
      state: 'offline',
      role: 'worker',
      public_ip: null,
      reach: null,
    } as MachineChoice
    expect(serverTiles(null, { nodes: [node] })).toEqual([
      {
        node: { id: 'm2', name: 'Spare', state: 'offline', role: 'worker', swarm_error: '' },
        machine: null,
        line: 'Offline',
        meters: [],
      },
    ])
  })

  it('should list none while it deploys nowhere', () => {
    expect(serverTiles(null, null)).toEqual([])
  })
})
