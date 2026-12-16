import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { usePlainChatAttached } from '../hooks/use-plain-chat-attached'
import { usePlainChatComposer } from '../hooks/use-plain-chat-composer'

const ticket = { key: 'S1-001', id: 't1', code: 'S1-001', title: 'Add login' }

function setup(disabledReason?: string) {
  const send = vi.fn(async () => {})
  const hook = renderHook(() => {
    const attached = usePlainChatAttached('project-composer')
    return { attached, composer: usePlainChatComposer({ chatId: 'c1', attached, send, disabledReason }) }
  })
  return { send, ...hook }
}

describe('usePlainChatComposer', () => {
  it('should send what is written with what waits above the box, its files, and then take what waited off', () => {
    const { result, send } = setup()
    const file = new File(['x'], 'shot.png')
    act(() => result.current.attached.addTicket(ticket))
    expect(result.current.composer.hasContext).toBe(true)

    act(() => result.current.composer.sendDraft('Is this big?', [file]))

    expect(send).toHaveBeenCalledWith({
      text: 'Is this big?\n\nAbout this ticket:\n- S1-001: Add login',
      attachments: [file],
    })
    expect(result.current.attached.hasAny).toBe(false)
  })

  it('should keep its own draft per chat, and say why it cannot be written in', () => {
    const { result } = setup('Only members can chat here.')
    expect(result.current.composer.draftId).toBe('agent:plain-chat-draft:c1')
    expect(result.current.composer).toMatchObject({ isDisabled: true, disabledReason: 'Only members can chat here.' })
  })
})
