import { describe, expect, it } from 'vitest'
import type { AppDevelopment, OutsideApp } from '@blacksmith/api'
import { notRunningOf } from '../not-running-of'

const dev = (fields: Partial<AppDevelopment>): AppDevelopment => ({
  developer: 'Ada',
  is_running: false,
  in_chat: false,
  chat: null,
  source_app: null,
  ...fields,
})
const outside = (development: AppDevelopment | null) => ({ name: 'Roadmap', development }) as OutsideApp

describe('notRunningOf', () => {
  it('should be null while the app runs, and for an app not in development', () => {
    expect(notRunningOf(outside(dev({ is_running: true })))).toBeNull()
    expect(notRunningOf(outside(null))).toBeNull()
  })

  it("should say it ran on the developer's computer when no chat ran it", () => {
    expect(notRunningOf(outside(dev({})))).toEqual({
      name: 'Roadmap',
      developer: 'Ada',
      ranIn: 'computer',
      chat: null,
      sourceApp: null,
    })
  })

  it("should give the chat to open only to the chat's owner", () => {
    const chat = { id: 's1', project: 'p1' }
    expect(notRunningOf(outside(dev({ in_chat: true, chat })))).toMatchObject({
      ranIn: 'chat',
      chat: { projectId: 'p1', sessionId: 's1' },
    })
    expect(notRunningOf(outside(dev({ in_chat: true })))).toMatchObject({
      ranIn: 'chat',
      chat: null,
    })
  })

  it('should give its developer the app it is made from, to run in a chat', () => {
    expect(notRunningOf(outside(dev({ source_app: 'app-1' })))?.sourceApp).toBe('app-1')
  })
})
