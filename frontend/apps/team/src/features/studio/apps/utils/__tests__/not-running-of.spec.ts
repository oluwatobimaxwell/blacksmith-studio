import { describe, expect, it } from 'vitest'
import type { AppDevelopment, OutsideApp } from '@blacksmith/api'
import { notRunningOf } from '../not-running-of'

const outside = (development: AppDevelopment | null) => ({ name: 'Roadmap', development }) as OutsideApp

describe('notRunningOf', () => {
  it('should be null while the app runs, and for an app not in development', () => {
    expect(notRunningOf(outside({ developer: 'Ada', is_running: true, chat: null }))).toBeNull()
    expect(notRunningOf(outside(null))).toBeNull()
  })

  it("should say it ran on the developer's computer when no chat ran it", () => {
    expect(notRunningOf(outside({ developer: 'Ada', is_running: false, chat: null }))).toEqual({
      name: 'Roadmap',
      developer: 'Ada',
      ranIn: 'computer',
      chat: null,
    })
  })

  it("should give the chat to open only to the chat's owner", () => {
    const chat = { id: 's1', project: 'p1', is_yours: true }
    expect(notRunningOf(outside({ developer: 'Ada', is_running: false, chat }))).toMatchObject({
      ranIn: 'your-chat',
      chat: { projectId: 'p1', sessionId: 's1' },
    })
    expect(
      notRunningOf(outside({ developer: 'Ada', is_running: false, chat: { ...chat, is_yours: false } })),
    ).toMatchObject({ ranIn: 'chat', chat: null })
  })
})
