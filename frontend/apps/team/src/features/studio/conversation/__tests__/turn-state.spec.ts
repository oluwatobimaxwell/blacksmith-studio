import { describe, expect, it } from 'vitest'
import { run } from '../../__tests__/fixtures'
import { turnStateOf } from '../utils/turn-state'

describe('turnStateOf', () => {
  it('should read who speaks, how the turn stands and whether its session is open off its run', () => {
    expect(turnStateOf(run('a', { state: 'queued' }))).toEqual({ speaker: 'teammate', status: 'queued', isLive: true })
    expect(turnStateOf(run('b', { state: 'running', phase: 'preparing' }))).toMatchObject({ status: 'setting-up' })
    expect(turnStateOf(run('c', { state: 'running', phase: 'working' }))).toMatchObject({ status: 'replying' })
    expect(turnStateOf(run('d', { state: 'succeeded', kind: 'qa' }))).toEqual({
      speaker: 'qa',
      status: 'idle',
      isLive: false,
    })
  })
})
