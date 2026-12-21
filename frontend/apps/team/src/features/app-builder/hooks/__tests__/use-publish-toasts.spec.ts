import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { usePublishToasts } from '../use-publish-toasts'

const heard = vi.hoisted(() => ({ id: '', onMessage: undefined as undefined | ((news: unknown) => void) }))
const toast = vi.fn()

vi.mock('@blacksmith/common/hooks', () => ({ useMe: () => ({ data: { id: 7 } }) }))
vi.mock('@blacksmith/ui-kit', () => ({ useToast: () => toast }))
vi.mock('@blacksmith/common/realtime', () => ({
  ChannelKind: { Workspace: 'workspace' },
  EventType: { AppPublish: 'app_publish' },
  useChannelEvent: (_kind: string, id: string, _event: string, options: { onMessage: (news: unknown) => void }) => {
    heard.id = id
    heard.onMessage = options.onMessage
  },
}))

const news = { app: 'a1', name: 'Focus Timer', version: '0.1.0', message: '', by: 7 }

describe('usePublishToasts', () => {
  beforeEach(() => toast.mockClear())

  it("should tell whoever pressed Publish how it went once it ends, on the workspace's channel", () => {
    renderHook(() => usePublishToasts('w1'))

    heard.onMessage!({ ...news, state: 'building' })
    heard.onMessage!({ ...news, state: 'published' })

    expect(heard.id).toBe('w1')
    expect(toast.mock.calls).toEqual([
      [{ intent: 'success', title: 'Focus Timer', description: '0.1.0 is published for the workspace.' }],
    ])
  })

  it('should tell nobody else, and say why it was turned down', () => {
    renderHook(() => usePublishToasts('w1'))

    heard.onMessage!({ ...news, state: 'published', by: 9 })
    heard.onMessage!({ ...news, state: 'refused', message: 'Focus Timer 0.1.0 is already uploaded.' })

    expect(toast.mock.calls).toEqual([
      [{ intent: 'danger', title: 'Focus Timer', description: 'Focus Timer 0.1.0 is already uploaded.' }],
    ])
  })
})
