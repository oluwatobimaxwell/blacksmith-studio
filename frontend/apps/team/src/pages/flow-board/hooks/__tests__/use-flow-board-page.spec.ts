import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Path } from '@/router/paths'
import { useFlowBoardPage } from '../use-flow-board-page'

const current = vi.hoisted(() => ({ project: { can_manage_sprints: true, is_flow: true } }))
const go = vi.fn()
const openTicket = vi.fn()

vi.mock('@/shared/hooks', () => ({ useCurrentProject: () => ({ projectId: 'p1', project: current.project }) }))
vi.mock('@blacksmith/common/place', () => ({ usePlace: () => ({ go }) }))
vi.mock('@/shared/ticket-link', () => ({ useTicketDrawer: () => ({ open: openTicket }) }))
vi.mock('@/shared/hooks/use-build-path', () => ({
  useBuildPath: () => ({ build: (path: string, params: Record<string, string>) => `${path}:${params.sprintId}` }),
}))
vi.mock('@/api/hooks/flow', () => ({
  useFlowBoard: () => ({ data: { board_id: 'board-1', stages: [], waiting_for_room: [], waiting_on: [], queued: [] } }),
}))
vi.mock('@/pages/sprint', () => ({
  useSprintBoardData: () => ({ tasks: [], currentUserId: 1, isLoading: false, errorMessage: null }),
  useBoardLayout: () => ({ layout: 'kanban', setLayout: vi.fn() }),
  BOARD_LAYOUTS: [],
}))

describe('useFlowBoardPage', () => {
  it('should let somebody who plans the work add a ticket to the board', () => {
    current.project = { can_manage_sprints: true, is_flow: true }
    const { result } = renderHook(() => useFlowBoardPage())

    result.current.addTask?.()

    expect(go).toHaveBeenCalledWith(`${Path.TaskNew}:board-1`)
  })

  it('should open a ticket in its drawer', () => {
    const { result } = renderHook(() => useFlowBoardPage())

    result.current.openTask({ id: 't1' } as never)

    expect(openTicket).toHaveBeenCalledWith('t1')
  })

  it('should not offer it to anybody else', () => {
    current.project = { can_manage_sprints: false, is_flow: true }
    const { result } = renderHook(() => useFlowBoardPage())

    expect(result.current.addTask).toBeUndefined()
  })
})
