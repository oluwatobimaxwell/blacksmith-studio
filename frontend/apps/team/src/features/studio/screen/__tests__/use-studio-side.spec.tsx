import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook, TestProviders } from '@blacksmith/test-utils'
import { sessionTarget } from '@/api/hooks/chat'
import { useStudioSide } from '../hooks/use-studio-side'

const wrapper = ({ children }: { children: ReactNode }) => (
  <TestProviders routerEntries={['/studio/s1/code']}>{children}</TestProviders>
)

describe('useStudioSide', () => {
  beforeEach(() => localStorage.clear())

  it('should widen the tabs over the chat and bring it back beside them', () => {
    const { result } = renderHook(() => useStudioSide(sessionTarget('p1', 's1'), true), { wrapper })
    expect(result.current.side).toBe('pane')

    act(() => result.current.toggleFull())
    expect(result.current.side).toBe('full')

    act(() => result.current.toggleFull())
    expect(result.current.side).toBe('pane')
  })

  it('should hide the tabs from the full width, showing the chat alone', () => {
    const { result } = renderHook(() => useStudioSide(sessionTarget('p1', 's1'), true), { wrapper })

    act(() => result.current.toggleFull())
    act(() => result.current.togglePane())

    expect(result.current.side).toBe('none')
  })

  it('should keep the full width for every tab and chat, opened again later', () => {
    const first = renderHook(() => useStudioSide(sessionTarget('p1', 's1'), true), { wrapper })
    act(() => first.result.current.toggleFull())
    first.unmount()

    const { result } = renderHook(() => useStudioSide(sessionTarget('p1', 's2'), true), { wrapper })

    expect(result.current.side).toBe('full')
  })

  it('should open the tabs the full width again once hidden and shown', () => {
    const { result } = renderHook(() => useStudioSide(sessionTarget('p1', 's1'), true), { wrapper })

    act(() => result.current.toggleFull())
    act(() => result.current.togglePane())
    act(() => result.current.togglePane())

    expect(result.current.side).toBe('full')
  })
})
