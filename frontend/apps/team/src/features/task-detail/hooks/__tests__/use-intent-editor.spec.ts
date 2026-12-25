import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Task } from '@blacksmith/api'
import { useIntentEditor } from '../use-intent-editor'

const mutate = vi.fn()

vi.mock('@blacksmith/ui-kit', () => ({ useToast: () => vi.fn() }))
vi.mock('@/api/hooks/flow', () => ({ useWriteFlowDraft: () => ({ mutate, isPending: false }) }))

const inPlan = { id: 't1', status: 'plan' } as Task

describe('useIntentEditor', () => {
  beforeEach(() => mutate.mockReset())

  it('should save the intent as changed, only once it differs from what is saved', () => {
    const { result } = renderHook(() => useIntentEditor(inPlan, 'Members sign in.', true))

    act(() => result.current.start())
    expect(result.current.canSave).toBe(false)
    act(() => result.current.setValue('Members sign in by email.'))
    act(() => result.current.save())

    expect(mutate.mock.lastCall?.[0]).toEqual({
      path: { task_id: 't1', part: 'intent' },
      body: { text: 'Members sign in by email.' },
    })
  })

  it('should not offer editing outside Plan or to someone who only reads', () => {
    const inBuild = { ...inPlan, status: 'build' } as Task

    expect(renderHook(() => useIntentEditor(inBuild, '', true)).result.current.canEdit).toBe(false)
    expect(renderHook(() => useIntentEditor(inPlan, '', false)).result.current.canEdit).toBe(false)
  })
})
