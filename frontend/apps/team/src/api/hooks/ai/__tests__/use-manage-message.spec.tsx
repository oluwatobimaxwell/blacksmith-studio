import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { renderHook, TestProviders, waitFor } from '@blacksmith/test-utils'
import { CONVERSATION_ID, buildUserMessage } from '@/__tests__/mocks/fixtures'
import { getMockState, patchMockState } from '@/__tests__/mocks/state'
import { useEditMessage, useUnsendMessage } from '@/api/hooks/ai'

const wrapper = ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>

describe('useEditMessage', () => {
  it('should PATCH the message content and stamp edited_at', async () => {
    patchMockState({
      messages: [buildUserMessage('helo', { id: 'm-edit' })],
    })
    const { result } = renderHook(() => useEditMessage(CONVERSATION_ID), {
      wrapper,
    })
    result.current.mutate({ messageId: 'm-edit', content: 'hello there' })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const target = getMockState().messages.find((m) => m.id === 'm-edit')
    expect(target?.content_blocks).toEqual([{ type: 'text', text: 'hello there' }])
    expect((target as { edited_at?: string } | undefined)?.edited_at).toBeTruthy()
  })
})

describe('useUnsendMessage', () => {
  it('should DELETE the message into a blanked tombstone', async () => {
    patchMockState({
      messages: [buildUserMessage('oops secret', { id: 'm-unsend' })],
    })
    const { result } = renderHook(() => useUnsendMessage(CONVERSATION_ID), {
      wrapper,
    })
    result.current.mutate({ messageId: 'm-unsend' })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const target = getMockState().messages.find((m) => m.id === 'm-unsend')
    expect(target?.content_blocks).toEqual([])
    expect((target as { is_deleted?: boolean } | undefined)?.is_deleted).toBe(true)
  })
})
