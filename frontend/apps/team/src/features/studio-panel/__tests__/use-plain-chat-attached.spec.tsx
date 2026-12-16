import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { usePlainChatAttached } from '../hooks/use-plain-chat-attached'

const ticket = { key: 'S1-001', id: 't1', code: 'S1-001', title: 'Add login' }

describe('usePlainChatAttached', () => {
  it('should keep a picked ticket above the box and send it with the message', () => {
    const { result } = renderHook(() => usePlainChatAttached('project-tickets'))
    act(() => result.current.addTicket(ticket))

    expect(result.current.tickets).toEqual([ticket])
    expect(result.current.hasAny).toBe(true)
    expect(result.current.toMessage('Is this big?')).toBe('Is this big?\n\nAbout this ticket:\n- S1-001: Add login')
  })
})
