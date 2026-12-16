import { describe, expect, it } from 'vitest'
import { commentInMessage, commentRequest } from '../comment-request'

describe('commentInMessage', () => {
  it('should read back the note and the quoted text a comment request names', () => {
    const sent = commentRequest('Reduce the length', 'The record sheet. Every "record" screen.', 'abc-123')

    expect(commentInMessage(sent)).toEqual({
      quote: { label: 'Comment on', text: 'The record sheet. Every "record" screen.' },
      text: 'Reduce the length',
    })
  })

  it('should leave any other message as it is', () => {
    expect(commentInMessage('Make it shorter')).toEqual({ quote: null, text: 'Make it shorter' })
  })
})
