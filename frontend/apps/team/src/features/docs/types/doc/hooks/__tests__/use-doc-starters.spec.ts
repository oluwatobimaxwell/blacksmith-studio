import { describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useAskAgentBox } from '../../../../hooks/use-ask-agent-box'
import { DOC_STARTERS } from '../../utils/doc-starters'
import { useDocStarters } from '../use-doc-starters'

describe('useDocStarters', () => {
  it('should open the Ask agent box on the starter, sending nothing yet', () => {
    const onAsk = vi.fn()
    const { result } = renderHook(() => {
      const ask = useAskAgentBox(onAsk)
      return { ask, starters: useDocStarters(ask) }
    })

    act(() => result.current.starters.ask(DOC_STARTERS[0]!))

    expect(result.current.ask.isOpen).toBe(true)
    expect(result.current.ask.request).toBe('/write-artifact A spec ')
    expect(onAsk).not.toHaveBeenCalled()
  })

  it('should offer nothing where the agent cannot be asked', () => {
    const { result } = renderHook(() => useDocStarters(useAskAgentBox(undefined)))

    expect(result.current.canAsk).toBe(false)
  })
})
