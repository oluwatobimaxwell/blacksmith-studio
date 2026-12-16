import { beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import type { DragEvent } from 'react'
import { usePlainChatAttached } from '../hooks/use-plain-chat-attached'

const THREATS = 'application/x-blacksmith-security-threats'
const threat = {
  key: 'k1',
  title: 'AWS credentials',
  severity: 'Critical',
  color: 'red.500',
  where: 'settings.py:2',
  findingIds: ['f1'],
}

function dropOf(type: string, data: string) {
  return {
    preventDefault: () => undefined,
    dataTransfer: { types: [type], getData: (asked: string) => (asked === type ? data : ''), dropEffect: '' },
  } as unknown as DragEvent
}

describe('usePlainChatAttached', () => {
  beforeEach(() => localStorage.clear())

  it('should hold threats dropped on the chat once each, name them in the next message, and clear them', () => {
    const { result } = renderHook(() => usePlainChatAttached('p1'))

    act(() => result.current.drop.handlers?.onDrop(dropOf(THREATS, JSON.stringify([threat]))))
    act(() => result.current.drop.handlers?.onDrop(dropOf(THREATS, JSON.stringify([threat]))))

    expect(result.current.threats).toHaveLength(1)
    expect(result.current.hasAny).toBe(true)
    expect(result.current.toMessage('Is this real?')).toContain('AWS credentials')
    act(() => result.current.clear())
    expect(result.current.hasAny).toBe(false)
  })

  it('should take nothing from a drop that carries neither threats nor docs', () => {
    const { result } = renderHook(() => usePlainChatAttached('p1'))

    act(() => result.current.drop.handlers?.onDrop(dropOf('text/plain', 'hello')))

    expect(result.current.hasAny).toBe(false)
  })
})
