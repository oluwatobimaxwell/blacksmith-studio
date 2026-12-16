import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { TestProviders, act, renderHook } from '@blacksmith/test-utils'
import { useSprintView } from '../use-sprint-view'

function renderView(entry = '/') {
  return renderHook(() => useSprintView(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <TestProviders routerEntries={[entry]}>{children}</TestProviders>
    ),
  })
}

describe('useSprintView', () => {
  it('should open on the tasks, as the board', () => {
    const { result } = renderView()

    expect(result.current.view).toBe('tasks')
    expect(result.current.layout).toBe('kanban')
  })

  it('should open the tab and layout a link names', () => {
    const { result } = renderView('/?view=dashboard&layout=table')

    expect(result.current.view).toBe('dashboard')
    expect(result.current.layout).toBe('table')
  })

  it('should switch to the dashboard', () => {
    const { result } = renderView()

    act(() => result.current.setView('dashboard'))

    expect(result.current.view).toBe('dashboard')
  })

  it('should switch the tasks to the list', () => {
    const { result } = renderView()

    act(() => result.current.setLayout('table'))

    expect(result.current.layout).toBe('table')
  })

  it('should fall back to the tasks on the board on junk values', () => {
    const { result } = renderView('/?view=gantt&layout=calendar')

    expect(result.current.view).toBe('tasks')
    expect(result.current.layout).toBe('kanban')
  })
})
