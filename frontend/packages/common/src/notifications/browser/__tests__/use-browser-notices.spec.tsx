import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useBrowserNotices } from '../hooks/use-browser-notices'
import type { ArrivedNotice } from '../utils'

let deliver: (notice: ArrivedNotice) => void = () => undefined
const markRead = vi.fn()
const shown: { title: string; options: NotificationOptions; onclick: (() => void) | null; close: () => void }[] = []

vi.mock('../../../hooks/use-me', () => ({ useMe: () => ({ data: { id: 7 } }) }))
vi.mock('../../use-mark-notification-read', () => ({ useMarkNotificationRead: () => ({ mutate: markRead }) }))
vi.mock('../../../realtime', async (actual) => ({
  ...(await actual<object>()),
  useChannelEvent: (_kind: string, _id: number, _event: string, options: { onMessage: (n: ArrivedNotice) => void }) => {
    deliver = options.onMessage
  },
}))

class FakeNotification {
  static permission: NotificationPermission = 'granted'
  onclick: (() => void) | null = null
  close = vi.fn()
  constructor(
    public title: string,
    public options: NotificationOptions,
  ) {
    shown.push(this)
  }
}

const notice = (path: string): ArrivedNotice => ({
  action: 'arrived',
  id: 'r1',
  kind: 'studio_chat_reply_done',
  title: 'Login page is done',
  body: 'All tests pass.',
  action_url: `${window.location.origin}${path}`,
})

function hide(isHidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => isHidden })
}

describe('useBrowserNotices', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    shown.length = 0
    markRead.mockReset()
    FakeNotification.permission = 'granted'
    vi.stubGlobal('Notification', FakeNotification)
    vi.spyOn(window, 'focus').mockImplementation(() => undefined)
    window.history.pushState({}, '', '/acme/projects/p1/studio/s1')
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    hide(false)
  })

  it('should show a notice that arrives while the tab is hidden', () => {
    hide(true)
    renderHook(() => useBrowserNotices(vi.fn()))

    deliver(notice('/acme/projects/p1/studio/s1'))
    vi.runAllTimers()

    expect(shown).toHaveLength(1)
    expect(shown[0]!.title).toBe('Login page is done')
    expect(shown[0]!.options).toEqual({ body: 'All tests pass.', tag: 'r1' })
  })

  it('should show a notice about another page while the tab is visible', () => {
    hide(false)
    renderHook(() => useBrowserNotices(vi.fn()))

    deliver(notice('/acme/projects/p1/studio/s2'))
    vi.runAllTimers()

    expect(shown).toHaveLength(1)
  })

  it('should stay quiet and mark it read when the visible tab is already on that page', () => {
    hide(false)
    renderHook(() => useBrowserNotices(vi.fn()))

    deliver(notice('/acme/projects/p1/studio/s1'))
    vi.runAllTimers()

    expect(shown).toHaveLength(0)
    expect(markRead).toHaveBeenCalledWith({ path: { id: 'r1' } })
  })

  it('should mark it read from the page it is about even with browser notifications off', () => {
    hide(false)
    FakeNotification.permission = 'default'
    renderHook(() => useBrowserNotices(vi.fn()))

    deliver(notice('/acme/projects/p1/studio/s1'))

    expect(markRead).toHaveBeenCalledWith({ path: { id: 'r1' } })
  })

  it('should stay quiet until the browser allows notifications', () => {
    hide(true)
    FakeNotification.permission = 'default'
    renderHook(() => useBrowserNotices(vi.fn()))

    deliver(notice('/acme/projects/p1/studio/s1'))
    vi.runAllTimers()

    expect(shown).toHaveLength(0)
  })

  it('should open the page and mark the notice read on a click', () => {
    hide(true)
    const navigate = vi.fn()
    renderHook(() => useBrowserNotices(navigate))

    deliver(notice('/acme/projects/p1/studio/s2'))
    vi.runAllTimers()
    shown[0]!.onclick!()

    expect(navigate).toHaveBeenCalledWith('/acme/projects/p1/studio/s2')
    expect(markRead).toHaveBeenCalledWith({ path: { id: 'r1' } })
    expect(shown[0]!.close).toHaveBeenCalled()
  })
})
