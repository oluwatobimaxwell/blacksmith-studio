import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { useBoardLayout } from '../use-board-layout'

const LAYOUTS = [
  { value: 'kanban', label: 'Board' },
  { value: 'table', label: 'List' },
  { value: 'flow', label: 'Flow' },
]

const at =
  (entry: string) =>
  ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>

describe('useBoardLayout', () => {
  it('should open a plain visit in the layout the page was last shown in', () => {
    const first = renderHook(() => useBoardLayout({ layouts: LAYOUTS, keepAs: 'work:p1' }), { wrapper: at('/board') })
    act(() => first.result.current.setLayout('flow'))
    first.unmount()

    const again = renderHook(() => useBoardLayout({ layouts: LAYOUTS, keepAs: 'work:p1' }), { wrapper: at('/board') })

    expect(again.result.current.layout).toBe('flow')
  })

  it('should keep a layout opened from a link too', () => {
    renderHook(() => useBoardLayout({ layouts: LAYOUTS, keepAs: 'work:p2' }), { wrapper: at('/board?layout=table') })

    const again = renderHook(() => useBoardLayout({ layouts: LAYOUTS, keepAs: 'work:p2' }), { wrapper: at('/board') })

    expect(again.result.current.layout).toBe('table')
  })

  it('should open in the first layout when the page keeps none', () => {
    const { result } = renderHook(() => useBoardLayout({ layouts: LAYOUTS }), { wrapper: at('/board') })

    expect(result.current.layout).toBe('kanban')
  })
})
