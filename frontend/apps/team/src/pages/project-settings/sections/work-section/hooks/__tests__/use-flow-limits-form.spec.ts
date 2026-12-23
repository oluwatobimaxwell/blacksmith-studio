import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Project } from '@blacksmith/api'
import { useFlowLimitsForm } from '../use-flow-limits-form'

const settings = vi.hoisted(() => ({ current: {} as Record<string, unknown> }))
const refetch = vi.fn()

vi.mock('@blacksmith/ui-kit', () => ({ useToast: () => vi.fn() }))
vi.mock('@/api/hooks/flow', () => ({
  useFlowSettings: () => ({ ...settings.current, refetch }),
  useFlowBoard: () => ({ data: undefined }),
  useUpdateFlowSettings: () => ({ mutate: vi.fn(), isPending: false }),
}))

const project = { id: 'p1', can_manage_sprints: true, is_flow: true } as Project
const fixed = {
  plan_limit: null,
  design_limit: null,
  build_limit: 3,
  test_limit: null,
  deploy_limit: null,
  auto_pull: false,
}

describe('useFlowLimitsForm', () => {
  beforeEach(() => {
    refetch.mockReset()
  })

  it('should say the limits could not be read and allow no change until they are', () => {
    settings.current = { data: undefined, isLoading: false, errorMessage: 'Network down' }
    const { result, rerender } = renderHook(() => useFlowLimitsForm(project))

    expect(result.current.loadError).toBe('Network down')
    expect(result.current.canEdit).toBe(false)

    act(() => result.current.retry())
    expect(refetch).toHaveBeenCalled()

    settings.current = { data: fixed, isLoading: false, errorMessage: undefined }
    rerender()
    expect(result.current.loadError).toBeNull()
    expect(result.current.canEdit).toBe(true)
    expect(result.current.fields.find((field) => field.key === 'build_limit')?.value).toBe(3)
  })

  it('should keep what is being edited when the settings are read again', () => {
    settings.current = { data: fixed, isLoading: false, errorMessage: undefined }
    const { result, rerender } = renderHook(() => useFlowLimitsForm(project))

    act(() => result.current.fields.find((field) => field.key === 'test_limit')?.set(5))
    settings.current = { data: { ...fixed }, isLoading: false, errorMessage: 'Network down' }
    rerender()

    expect(result.current.fields.find((field) => field.key === 'test_limit')?.value).toBe(5)
    expect(result.current.isDirty).toBe(true)
    expect(result.current.isStale).toBe(true)
  })
})
