import { describe, expect, it } from 'vitest'
import type { ProjectSession } from '@blacksmith/api'
import { studioStanding } from '../utils/studio-standing'

const chat = (state: string | null, phase = 'ready') =>
  ({ latest_run: state && { state, phase, kind: 'session', end_asked_at: null } }) as Pick<ProjectSession, 'latest_run'>

describe('studioStanding', () => {
  it('should be working while any chat works, ready while any waits for a message, else idle', () => {
    expect(
      studioStanding([chat('running', 'ready'), chat('running', 'replying'), chat('running', 'replying')]),
    ).toEqual({ tone: 'working', text: '2 chats working' })
    expect(studioStanding([chat('running', 'ready'), chat('succeeded', 'done')])).toEqual({
      tone: 'ready',
      text: '1 chat ready',
    })
    expect(studioStanding([chat('succeeded', 'done'), chat(null)])).toEqual({ tone: 'idle', text: '' })
  })
  it('should say chats wait for a machine before saying they are ready, never that they work', () => {
    expect(studioStanding([chat('queued', 'preparing'), chat('running', 'ready')])).toEqual({
      tone: 'waiting',
      text: '1 chat waiting for an agent computer',
    })
  })
})
