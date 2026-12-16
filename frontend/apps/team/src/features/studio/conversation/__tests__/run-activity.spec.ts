import { describe, expect, it } from 'vitest'
import { isReplying, isSessionLive, isSettingUp } from '../utils/run-activity'

const run = (state: string, phase = '') => ({ state, phase }) as Parameters<typeof isReplying>[0]

describe('run activity', () => {
  it('should read a session waiting for a message as live but not replying', () => {
    expect([isSessionLive(run('running', 'ready')), isReplying(run('running', 'ready'))]).toEqual([true, false])
  })

  it('should read a session working on a reply as replying', () => {
    expect(isReplying(run('running', 'writing'))).toBe(true)
    expect(isReplying(run('running', 'landing'))).toBe(true)
  })

  it('should read a queued or preparing session as setting up, not replying', () => {
    expect([isSettingUp(run('queued')), isReplying(run('queued'))]).toEqual([true, false])
    expect([isSettingUp(run('running', 'preparing')), isReplying(run('running', 'preparing'))]).toEqual([true, false])
  })

  it('should read an ended session as none of them', () => {
    const ended = run('succeeded')
    expect([isSessionLive(ended), isReplying(ended), isSettingUp(ended)]).toEqual([false, false, false])
  })
})
