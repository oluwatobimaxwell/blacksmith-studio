import { describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import type { Task } from '@blacksmith/api'
import type { ReactNode } from 'react'
import { FlowRoomContext } from '../../context/flow-room-context'
import type { FlowRoom } from '../../utils'
import { useFlowTicketMenu } from '../use-flow-ticket-menu'

const project = { is_flow: true, can_manage_sprints: true }
const mutation = { mutate: vi.fn(), isPending: false }

vi.mock('@blacksmith/common/hooks', async (original) => ({
  ...(await original<typeof import('@blacksmith/common/hooks')>()),
  useCurrentProject: () => ({ project }),
  useFailureToast: () => () => () => undefined,
}))
vi.mock('@blacksmith/common/org', () => ({ useCurrentUserId: () => 7 }))
vi.mock('@/api/hooks/flow', () => ({
  useFlowBlock: () => mutation,
  useFlowUnblock: () => mutation,
  useFlowUrgent: () => mutation,
  useFlowNotUrgent: () => mutation,
  useFlowStopWaiting: () => mutation,
}))

const ticket = (extra: Partial<Task> = {}) =>
  ({ id: 't1', status: 'build', blocked_reason: '', expedite: false, ...extra }) as Task
const labels = (task: Task) =>
  renderHook(() => useFlowTicketMenu(task)).result.current.items.map((item) => 'label' in item && item.label)

describe('useFlowTicketMenu', () => {
  it('should offer blocking and urgency on an open Flow ticket', () => {
    expect(labels(ticket())).toEqual(['Mark as blocked…', 'Mark as urgent'])
  })

  it('should offer clearing what it has on', () => {
    expect(labels(ticket({ blocked_reason: 'Keys', expedite: true }))).toEqual(['Clear the block', 'No longer urgent'])
  })

  it('should leave urgency to somebody who plans the work', () => {
    project.can_manage_sprints = false
    expect(labels(ticket())).toEqual(['Mark as blocked…'])
    project.can_manage_sprints = true
  })

  it('should offer nothing on a closed ticket', () => {
    expect(labels(ticket({ status: 'done' }))).toEqual([])
  })

  const waitingLabels = (askedBy: number) => {
    const waiting = { task_id: 't1', stage: 'deploy', place: 2, blocked: false, asked_by_id: askedBy } as const
    const room: FlowRoom = { queued: new Map([['t1', waiting]]), hinted: new Set() }
    const wrapper = ({ children }: { children: ReactNode }) => (
      <FlowRoomContext.Provider value={room}>{children}</FlowRoomContext.Provider>
    )
    const { result } = renderHook(() => useFlowTicketMenu(ticket()), { wrapper })
    return result.current.items.map((item) => 'label' in item && item.label)
  }

  it('should offer to stop a ticket waiting to whoever asked the move', () => {
    project.can_manage_sprints = false
    expect(waitingLabels(7)).toContain('Stop waiting for Deploy')
    project.can_manage_sprints = true
  })

  it("should offer to stop somebody else's wait only to whoever plans the work", () => {
    expect(waitingLabels(9)).toContain('Stop waiting for Deploy')
    project.can_manage_sprints = false
    expect(waitingLabels(9)).not.toContain('Stop waiting for Deploy')
    project.can_manage_sprints = true
  })

  it('should offer nothing off Flow', () => {
    project.is_flow = false
    expect(labels(ticket())).toEqual([])
    project.is_flow = true
  })
})
