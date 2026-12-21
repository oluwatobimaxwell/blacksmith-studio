import { beforeAll, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useAskAgentBox } from '../use-ask-agent-box'

const ELEMENT = { selector: '#swap', text: 'Swap a day', width: 109, height: 36, component: '' }

describe('useAskAgentBox', () => {
  beforeAll(() => {
    URL.createObjectURL = vi.fn(() => 'blob:picture')
    URL.revokeObjectURL = vi.fn()
  })

  it('should open on an element picked, and send the change with where the element is', () => {
    const onAsk = vi.fn()
    const { result } = renderHook(() => useAskAgentBox(onAsk))

    act(() => result.current.askAbout(ELEMENT, new ArrayBuffer(4)))
    expect([result.current.isOpen, result.current.asked?.element.selector]).toEqual([true, '#swap'])
    act(() => result.current.setRequest('Make it green'))
    act(() => result.current.send())

    expect(onAsk).toHaveBeenCalledWith(
      'Make it green\n\nThe element it is about: #swap · “Swap a day” · 109×36 px',
      expect.any(File),
    )
    expect([result.current.isOpen, result.current.asked, result.current.request]).toEqual([false, null, ''])
  })

  it('should ask about the whole artifact once the element is let go', () => {
    const onAsk = vi.fn()
    const { result } = renderHook(() => useAskAgentBox(onAsk))

    act(() => result.current.askAbout(ELEMENT, new ArrayBuffer(4)))
    act(() => result.current.forgetElement())
    act(() => result.current.setRequest('Add Thursday'))
    act(() => result.current.send())

    expect(onAsk).toHaveBeenCalledWith('Add Thursday', undefined)
  })

  it('should not be on offer where nobody can be asked', () => {
    const { result } = renderHook(() => useAskAgentBox(undefined))

    expect(result.current.isAvailable).toBe(false)
  })
})
