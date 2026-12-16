import { describe, expect, it, vi } from 'vitest'
import { BaseProviders, renderHook } from '@blacksmith/test-utils'
import type { Sprint } from '@blacksmith/api'
import { useSprintStartPrompt } from '../use-sprint-start-prompt'

vi.mock('@/api/hooks/sprints', () => ({
  useStartSprintWhenReady: () => ({ mutate: vi.fn(), isPending: false }),
}))

function sprint(over: Partial<Sprint> = {}): Sprint {
  return {
    id: 's1',
    name: 'Sprint 03',
    status: 'planned',
    awaiting_acceptance: false,
    ...over,
  } as Sprint
}

describe('useSprintStartPrompt', () => {
  it('should offer a start on a planned sprint', () => {
    const { result } = renderHook(() => useSprintStartPrompt({ sprint: sprint() }), { wrapper: BaseProviders })
    expect(result.current.canStart).toBe(true)
  })

  it('should not offer a start while the sprint waits for acceptance', () => {
    const { result } = renderHook(() => useSprintStartPrompt({ sprint: sprint({ awaiting_acceptance: true }) }), {
      wrapper: BaseProviders,
    })
    expect(result.current.canStart).toBe(false)
  })

  it('should not offer a start once the sprint is running', () => {
    const { result } = renderHook(() => useSprintStartPrompt({ sprint: sprint({ status: 'active' }) }), {
      wrapper: BaseProviders,
    })
    expect(result.current.canStart).toBe(false)
  })
})
