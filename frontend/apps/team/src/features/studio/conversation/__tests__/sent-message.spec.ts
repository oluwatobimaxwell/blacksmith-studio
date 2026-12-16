import { describe, expect, it } from 'vitest'
import { message } from '../../__tests__/fixtures'
import { sentMessageOf } from '../utils/sent-message'

describe('sentMessageOf', () => {
  it('should keep who said a code chat message, what and when', () => {
    const sent = sentMessageOf(
      message('m1', '2026-12-15T10:00:00Z', { body: 'Hello', author: { id: 7, name: 'Tobi' } as never }),
    )
    expect(sent).toMatchObject({
      id: 'm1',
      authorId: 7,
      authorName: 'Tobi',
      body: 'Hello',
      sentAt: '2026-12-15T10:00:00Z',
      attachments: [],
    })
  })
})
