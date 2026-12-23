import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Project, SwitchPlan } from '@blacksmith/api'
import { CHANGED_SINCE_READ } from '../../utils'
import { useDeliverySwitchDialog } from '../use-delivery-switch-dialog'

const preview = vi.hoisted(() => ({ current: {} as Record<string, unknown> }))
const mutate = vi.fn()
const refetch = vi.fn()
const toast = vi.fn()
const failed = vi.fn()

vi.mock('@blacksmith/ui-kit', () => ({
  useDisclosure: () => ({ isOpen: true, onOpen: vi.fn(), onClose: vi.fn() }),
  useToast: () => toast,
}))
vi.mock('@blacksmith/common/hooks', () => ({ useFailureToast: () => () => failed }))
vi.mock('@/api/hooks/flow', () => ({
  useDeliverySwitchPreview: () => ({ ...preview.current, refetch }),
  useDeliverySwitch: () => ({ mutate, isPending: false }),
}))

const project = { id: 'p1', is_flow: false } as Project
const plan: SwitchPlan = {
  to: 'flow',
  refusal: '',
  revision: 'r1',
  goals: [],
  sprints_completed: [],
  sprints_archived: [],
  sprints_restored: [],
  calls_cancelled: 0,
  tickets: [{ status: 'build', count: 1 }],
  kept_on_backlog: 0,
  dependencies_dropped: [],
}
const read = { data: plan, isLoading: false, isFetching: false, isError: false }

describe('useDeliverySwitchDialog', () => {
  beforeEach(() => {
    mutate.mockReset()
    refetch.mockReset()
    toast.mockReset()
    failed.mockReset()
  })

  it('should confirm the mode and the revision of the preview that was read', () => {
    preview.current = read
    const { result } = renderHook(() => useDeliverySwitchDialog(project))

    act(() => result.current.confirm())

    expect(mutate.mock.calls[0]?.[0]).toEqual({
      path: { project_id: 'p1' },
      body: { to: 'flow', revision: 'r1' },
    })
  })

  it('should read the preview again and say so when the work changed since it was read', () => {
    preview.current = read
    const { result } = renderHook(() => useDeliverySwitchDialog(project))

    act(() => result.current.confirm())
    act(() => mutate.mock.calls[0]?.[1].onError({ status: 409 }))

    expect(refetch).toHaveBeenCalled()
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: CHANGED_SINCE_READ }))
    expect(failed).not.toHaveBeenCalled()
  })

  it('should allow no confirmation while the preview is read again or failed', () => {
    preview.current = { ...read, isFetching: true }
    const { result, rerender } = renderHook(() => useDeliverySwitchDialog(project))
    expect(result.current.canConfirm).toBe(false)

    preview.current = { ...read, isError: true }
    rerender()
    expect(result.current.canConfirm).toBe(false)

    preview.current = read
    rerender()
    expect(result.current.canConfirm).toBe(true)
  })
})
