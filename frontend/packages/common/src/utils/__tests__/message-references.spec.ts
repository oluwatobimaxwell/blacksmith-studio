import { describe, expect, it } from 'vitest'
import type { ConversationMessage } from '@blacksmith/ui-kit'
import { withMessageReferences } from '../message-references'

const message = (text: string): ConversationMessage => ({
  id: 'm-1',
  senderId: 'user:me',
  createdAt: '2026-12-02T10:00:00Z',
  contentBlocks: [{ type: 'text', text }],
})

describe('withMessageReferences', () => {
  it('should show the docs a message is about as cards, above the words left', () => {
    const shown = withMessageReferences(
      message('Is this current?\n\nAbout this doc:\n- "Setup", docs/setup.md in the codebase (/docs/code)'),
    )

    expect(shown.contentBlocks).toEqual([{ type: 'text', text: 'Is this current?' }])
    expect(shown.references).toEqual([
      { id: '0:docs/setup.md', title: 'Setup', detail: 'docs/setup.md', kind: 'code', href: '/docs/code' },
    ])
  })

  it('should keep no empty words when the message was only the docs', () => {
    expect(withMessageReferences(message('About this doc:\n- "Goals" (/docs/d-1)')).contentBlocks).toEqual([])
  })

  it('should leave a message about no doc as it was', () => {
    const plain = message('Hello')
    expect(withMessageReferences(plain)).toBe(plain)
  })
})
