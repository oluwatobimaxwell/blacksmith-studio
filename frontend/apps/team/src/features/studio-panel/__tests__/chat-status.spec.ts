import { describe, expect, it } from 'vitest'
import type { ProjectSession } from '@blacksmith/api'
import { chatStatus } from '../utils/chat-status'

const withRun = (latest_run: unknown) => ({ latest_run }) as Pick<ProjectSession, 'latest_run'>

describe('chatStatus', () => {
  it('should say what the studio header says of the same session', () => {
    expect(chatStatus(withRun(null))).toEqual({ text: 'Not started', tone: 'idle' })
    expect(chatStatus(withRun({ state: 'succeeded', phase: 'done', kind: 'session', end_asked_at: null }))).toEqual({
      text: 'Session ended',
      tone: 'idle',
    })
    expect(chatStatus(withRun({ state: 'running', phase: 'ready', kind: 'session', end_asked_at: null }))).toEqual({
      text: 'Agent is ready',
      tone: 'ready',
    })
    expect(
      chatStatus(withRun({ state: 'running', phase: 'replying', kind: 'session', end_asked_at: null })),
    ).toMatchObject({ tone: 'working' })
  })
  it('should say a turn waits for a machine, not that it works', () => {
    expect(chatStatus(withRun({ state: 'queued', phase: 'preparing', kind: 'session', end_asked_at: null }))).toEqual({
      text: 'Waiting for an agent computer',
      tone: 'waiting',
    })
    expect(chatStatus(withRun({ state: 'queued', phase: 'preparing', kind: 'qa', end_asked_at: null }))).toEqual({
      text: 'Agent is waiting to start',
      tone: 'waiting',
    })
  })
})
