import { describe, expect, it } from 'vitest'
import { serversSummary } from '../servers-summary'

const tile = (name: string, state: 'online' | 'waiting' | 'offline', line: string = state) => ({
  node: { id: name, name, state, role: 'manager' as const, swarm_error: '' },
  line,
})

describe('serversSummary', () => {
  it('should say there are none yet, with no colour and no rows', () => {
    expect(serversSummary([])).toEqual({ line: 'No servers yet', intent: null, rows: [], more: 0 })
  })

  it('should say how a single server stands and list it with its address', () => {
    expect(serversSummary([tile('web-1', 'online', '5.6.7.8')])).toEqual({
      line: 'Online',
      intent: 'success',
      rows: [{ id: 'web-1', name: 'web-1', line: '5.6.7.8', intent: 'success' }],
      more: 0,
    })
    expect(serversSummary([tile('web-1', 'offline', 'Offline')])).toMatchObject({ line: 'Offline', intent: 'danger' })
  })

  it('should count several by the worst of them and list the worst first', () => {
    expect(serversSummary([tile('a', 'online'), tile('b', 'online')])).toMatchObject({
      line: 'All 2 online',
      intent: 'success',
    })
    const summary = serversSummary([
      tile('a', 'online'),
      tile('b', 'waiting'),
      tile('c', 'offline'),
      tile('d', 'online'),
    ])
    expect(summary).toMatchObject({ line: '1 of 4 offline', intent: 'danger', more: 1 })
    expect(summary.rows.map((row) => row.name)).toEqual(['c', 'b', 'a'])
    expect(serversSummary([tile('a', 'waiting'), tile('b', 'online')])).toMatchObject({
      line: '1 of 2 waiting to connect',
      intent: 'warning',
    })
  })
})
