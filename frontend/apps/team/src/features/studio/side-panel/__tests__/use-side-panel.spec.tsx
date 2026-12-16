import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { act, renderHook, TestProviders } from '@blacksmith/test-utils'
import { chatOwnerId, sessionTarget } from '@/api/hooks/chat'
import { useSidePanel } from '../hooks/use-side-panel'
import { buildTimeline } from '../../conversation/utils/build-timeline'
import { run } from '../../__tests__/fixtures'

const items = buildTimeline({
  runs: [run('a', { state: 'running', ended_at: null, steps: [{ seq: 1, line: 'reading `a.py`' }] })],
  messages: [],
  typing: {},
})

function panel(url = '/') {
  const target = sessionTarget('p1', 's1')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <TestProviders routerEntries={[url]}>{children}</TestProviders>
  )
  return renderHook(() => useSidePanel(chatOwnerId(target), items), { wrapper })
}

describe('useSidePanel', () => {
  it('should have nothing picked to begin with', () => {
    expect(panel().result.current.selection).toBeNull()
  })

  it('should keep a picked step, and read it back from the chat as it is now', () => {
    const { result } = panel()

    act(() => result.current.open({ type: 'work', id: 'a:1', steps: [] }))

    const selection = result.current.selection
    expect(selection?.type === 'work' && [selection.steps.length, selection.isLive]).toEqual([1, true])
  })

  it('should put a step away once closed', () => {
    const { result } = panel()
    act(() => result.current.open({ type: 'work', id: 'a:1', steps: [] }))

    act(() => result.current.closeStep())

    expect(result.current.selection).toBeNull()
  })
})
