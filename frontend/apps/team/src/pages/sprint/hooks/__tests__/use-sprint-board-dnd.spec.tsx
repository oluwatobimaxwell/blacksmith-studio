import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { DragEndEvent } from '@dnd-kit/core'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@blacksmith/test-utils'
import { tasksListOptions, type Task } from '@blacksmith/api'
import { useSprintBoardDnd } from '../use-sprint-board-dnd'

const mutate = vi.fn()
const toast = vi.fn()

vi.mock('@/api/hooks/tasks', () => ({ useTransitionTask: () => ({ mutate }) }))
vi.mock('@/shared/hooks', () => ({ useDoneTransition: () => ({ attempt: vi.fn(), dialog: null }) }))
vi.mock('@blacksmith/ui-kit', async (original) => ({
  ...(await original<typeof import('@blacksmith/ui-kit')>()),
  useToast: () => toast,
}))

const SPRINT = 'sprint-1'
// The board's own query: sprint plus page size. The drop has to land here.
const BOARD_KEY = tasksListOptions({ query: { sprint_id: SPRINT, page_size: 100 } }).queryKey

function task(id: string, status: Task['status'], canReview = true): Task {
  return {
    id,
    status,
    order: 1000,
    created_at: '2026-10-01T10:00:00Z',
    capabilities: {
      can_delete: { state: false, reason: '' },
      can_request_review: { state: canReview, reason: canReview ? '' : 'Your trial has ended.' },
    },
  } as Task
}

function drop(id: string, lane: string): DragEndEvent {
  return { active: { id }, over: { id: lane, data: { current: {} } } } as unknown as DragEndEvent
}

function renderBoard(tasks: Task[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(BOARD_KEY, { results: tasks, count: tasks.length, total_pages: 1, page: 1, page_size: 100 })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(() => useSprintBoardDnd({ sprintId: SPRINT, tasks }), { wrapper })
  const statusOf = (id: string) =>
    (client.getQueryData(BOARD_KEY) as { results: Task[] }).results.find((t) => t.id === id)?.status
  return { result, statusOf }
}

describe('useSprintBoardDnd', () => {
  beforeEach(() => {
    mutate.mockReset()
    toast.mockReset()
  })

  it('should move the card in the list the board reads, at once', () => {
    const { result, statusOf } = renderBoard([task('t1', 'todo')])

    act(() => result.current.onDragEnd(drop('t1', 'in_progress')))

    expect(statusOf('t1')).toBe('in_progress')
    expect(mutate).toHaveBeenCalledOnce()
  })

  it('should put the card back when the move is refused', () => {
    const { result, statusOf } = renderBoard([task('t1', 'todo')])
    mutate.mockImplementation((_vars, { onError }) => onError(new Error('No')))

    act(() => result.current.onDragEnd(drop('t1', 'in_progress')))

    expect(statusOf('t1')).toBe('todo')
  })

  it('should block In review and say why when the plan has no review', () => {
    const { result, statusOf } = renderBoard([task('t1', 'in_progress', false)])

    expect(result.current.blockedLanes.in_review).toBe('Your trial has ended.')
    act(() => result.current.onDragEnd(drop('t1', 'in_review')))

    expect(mutate).not.toHaveBeenCalled()
    expect(statusOf('t1')).toBe('in_progress')
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ description: 'Your trial has ended.' }))
  })
})
