import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Task } from '@blacksmith/api'
import { useFlowApprove } from '../use-flow-approve'

const mutate = vi.fn()
const attempt = vi.fn()
const toast = vi.fn()

vi.mock('@blacksmith/ui-kit', () => ({ useToast: () => toast }))
vi.mock('@/api/hooks/flow', () => ({ useFlowMerge: () => ({ mutate, isPending: false, variables: undefined }) }))
vi.mock('@/shared/hooks', () => ({ useDoneTransition: () => ({ attempt, dialog: null }) }))

const ticket = (fields: Partial<Task>) => ({ id: 't1', code: 'PAY-7', ...fields }) as Task

describe('useFlowApprove', () => {
  beforeEach(() => {
    mutate.mockReset()
    attempt.mockReset()
    toast.mockReset()
  })

  it('should merge the open pull request of the ticket approved', () => {
    const { result } = renderHook(() => useFlowApprove())

    act(() => result.current.approve(ticket({ pull_request_status: 'open' })))

    expect(mutate.mock.calls[0]?.[0]).toEqual({ path: { id: 't1' } })
    expect(attempt).not.toHaveBeenCalled()
  })

  it('should close a ticket with no pull request through the completion note', () => {
    const { result } = renderHook(() => useFlowApprove())

    act(() => result.current.approve(ticket({ pull_request_status: null })))

    expect(attempt).toHaveBeenCalled()
    expect(mutate).not.toHaveBeenCalled()
  })

  it('should say why the merge was refused, and leave the ticket in Deploy', () => {
    const { result } = renderHook(() => useFlowApprove())

    act(() => result.current.approve(ticket({ pull_request_status: 'open' })))
    act(() => mutate.mock.calls[0]?.[1].onError(new Error('A check failed on the pull request.')))

    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'PAY-7 is still in Deploy',
        description: 'A check failed on the pull request.',
      }),
    )
  })
})
