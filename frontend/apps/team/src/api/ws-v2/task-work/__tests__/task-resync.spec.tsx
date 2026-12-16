import { describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { projectSessionsQaRetrieveQueryKey, tasksDesignReviewRetrieveQueryKey } from '@blacksmith/api'
import { useTaskResync } from '../use-task-resync'

const handlers = vi.hoisted(() => new Map<string, (message: { data: unknown }) => void>())

vi.mock('@blacksmith/common/realtime', () => ({
  ChannelKind: { Project: 'project' },
  EventType: { TaskLive: 'task_live' },
  useOnRejoin: vi.fn(),
  useWebsocket: (
    _kind: string,
    _id: string,
    _type: string,
    options: { where: { action: string }; onMessage: (message: { data: unknown }) => void },
  ) => {
    handlers.set(options.where.action, options.onMessage)
  },
}))

describe('useTaskResync', () => {
  it("should read a ticket's design review again when it is announced as changed", () => {
    const client = new QueryClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    )
    renderHook(() => useTaskResync('p1'), { wrapper })

    handlers.get('design_review')!({ data: { action: 'design_review', task_id: 't1' } })

    expect(invalidate).toHaveBeenCalledWith({ queryKey: tasksDesignReviewRetrieveQueryKey({ path: { id: 't1' } }) })
  })

  it("should read a chat's test cases again when they are announced as changed", () => {
    const client = new QueryClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    )
    renderHook(() => useTaskResync('p1'), { wrapper })

    handlers.get('qa')!({ data: { action: 'qa', session_id: 's1' } })

    expect(invalidate).toHaveBeenCalledWith({ queryKey: projectSessionsQaRetrieveQueryKey({ path: { id: 's1' } }) })
  })
})
