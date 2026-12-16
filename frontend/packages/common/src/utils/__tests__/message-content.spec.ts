import { describe, expect, it } from 'vitest'
import type { Message } from '@blacksmith/api'
import { toConversationMessages, agentSenderId } from '../conversation'
import { stripInlinedFiles } from '../message-content'

describe('stripInlinedFiles', () => {
  it('should leave ordinary text alone', () => {
    expect(stripInlinedFiles('Take a look at this')).toBe('Take a look at this')
  })

  it('should remove an inlined file body', () => {
    const text = `Take a look\n<file name="spec.md">\n# Spec\nlots of body\n</file>`
    expect(stripInlinedFiles(text)).toBe('Take a look')
  })

  it('should return empty when the block held only a file body', () => {
    expect(stripInlinedFiles('<file name="spec.md">\nbody\n</file>')).toBe('')
  })

  it('should remove every file block, not just the first', () => {
    const text = '<file name="a.md">a</file>\nmid\n<file name="b.md">b</file>'
    expect(stripInlinedFiles(text)).toBe('mid')
  })

  it('should cut a body whose closing tag never arrived', () => {
    const text = 'Look\n<file name="spec.md">\nunterminated body'
    expect(stripInlinedFiles(text)).toBe('Look')
  })
})

describe('toConversationMessages with a legacy inlined file', () => {
  it('should drop the block so the bubble renders nothing for it', () => {
    const message = {
      id: 'm',
      role: 'user',
      content_blocks: [{ type: 'text', text: '<file name="spec.md">\nbody\n</file>' }],
      created_at: '2026-07-04T00:00:00Z',
      sender_user: 1,
    } as unknown as Message

    const [out] = toConversationMessages([message], agentSenderId('adaeze'), 1)

    expect(out?.contentBlocks).toEqual([])
  })
})
