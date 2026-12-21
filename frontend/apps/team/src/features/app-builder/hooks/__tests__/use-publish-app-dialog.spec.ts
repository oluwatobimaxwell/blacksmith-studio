import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { usePublishAppDialog } from '../use-publish-app-dialog'

const plan = vi.hoisted(() => ({ data: undefined as unknown }))
const mutate = vi.fn()

vi.mock('@/api/hooks/apps', () => ({
  useAppPublishPlan: () => plan,
  usePublishApp: () => ({ mutate, isPending: false }),
}))
vi.mock('@blacksmith/common/hooks', () => ({ useFailureToast: () => () => vi.fn() }))

const ready = { saved: '1.0.0', published: '1.0.0', suggested: '1.0.1', can_publish: true, latest: null }

describe('usePublishAppDialog', () => {
  beforeEach(() => {
    plan.data = ready
    mutate.mockClear()
  })

  it('should offer the suggested version until one is typed, and publish the one shown', () => {
    const { result } = renderHook(() => usePublishAppDialog('w1', 'a1'))
    expect(result.current.version).toBe('1.0.1')

    act(() => result.current.setVersion('1.1.0 '))
    act(() => result.current.submit())

    expect(mutate).toHaveBeenCalledWith(
      { path: { org_id: 'w1', app_id: 'a1' }, body: { version: '1.1.0' } },
      expect.anything(),
    )
  })

  it('should not publish again while one is building, or for someone who may not publish', () => {
    plan.data = { ...ready, latest: { version: '1.0.1', state: 'building', message: '' } }
    const building = renderHook(() => usePublishAppDialog('w1', 'a1')).result.current
    plan.data = { ...ready, can_publish: false }
    const member = renderHook(() => usePublishAppDialog('w1', 'a1')).result.current

    expect([building.canSubmit, building.isSubmitting]).toEqual([false, true])
    expect(member.canSubmit).toBe(false)
  })
})
