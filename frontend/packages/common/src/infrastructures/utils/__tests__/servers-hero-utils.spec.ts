import { describe, expect, it } from 'vitest'
import { fleetMeters } from '../fleet-meters'
import { serversHeadline } from '../servers-headline'

const tile = (id: string, state: string, meters: { label: string; percent: number }[] = []) => ({
  node: { id, name: `Server ${id}`, state, role: 'worker', swarm_error: '' },
  line: state,
  meters: meters.map((meter) => ({ ...meter, detail: '' })),
})

describe('fleetMeters', () => {
  it('should average each meter across the servers that report it', () => {
    expect(
      fleetMeters([
        tile('1', 'online', [
          { label: 'CPU', percent: 20 },
          { label: 'Disk', percent: 50 },
        ]),
        tile('2', 'online', [{ label: 'CPU', percent: 40 }]),
        tile('3', 'offline'),
      ]).map(({ label, percent }) => [label, percent]),
    ).toEqual([
      ['CPU', 30],
      ['Disk', 50],
    ])
  })
})

describe('serversHeadline', () => {
  it('should say how the servers stand, then how many and which is main', () => {
    expect(serversHeadline([tile('1', 'online'), tile('2', 'offline')] as never, '1')).toEqual({
      title: '1 of 2 offline',
      line: '2 servers · Server 1 is the main one',
    })
  })

  it('should leave the main one unsaid with a single server', () => {
    expect(serversHeadline([tile('1', 'online')] as never, '1').line).toBe('1 server')
  })
})
