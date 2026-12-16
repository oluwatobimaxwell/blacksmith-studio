import { describe, expect, it } from 'vitest'
import { splitInlineCode } from '../split-inline-code'

describe('splitInlineCode', () => {
  it('should cut a sentence at its backtick pairs', () => {
    expect(splitInlineCode('Read `limit` from `settings`.')).toEqual([
      { text: 'Read ', isCode: false },
      { text: 'limit', isCode: true },
      { text: ' from ', isCode: false },
      { text: 'settings', isCode: true },
      { text: '.', isCode: false },
    ])
  })

  it('should leave an unmatched backtick in the text', () => {
    expect(splitInlineCode('a ` b')).toEqual([{ text: 'a ` b', isCode: false }])
  })
})
