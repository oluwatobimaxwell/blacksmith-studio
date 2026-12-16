import { describe, expect, it } from 'vitest'
import { docToWords, wordsToDoc } from '../editing/words-doc'

describe('wordsToDoc', () => {
  it('should make a paragraph a line, with each run marked', () => {
    expect(wordsToDoc('**Upload API**\nsigns ~~it~~')).toEqual({
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Upload API', marks: [{ type: 'bold' }] }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'signs ' },
            { type: 'text', text: 'it', marks: [{ type: 'strike' }] },
          ],
        },
      ],
    })
  })

  it('should keep an empty line as an empty paragraph', () => {
    expect(wordsToDoc('')).toEqual({ type: 'doc', content: [{ type: 'paragraph' }] })
  })
})

describe('docToWords', () => {
  it('should read marked words back as they were', () => {
    const words = '**Upload API** signs *the* `url`\n~~old~~ line'
    expect(docToWords(wordsToDoc(words))).toBe(words)
  })

  it('should read lists, links, underlines and colours back as they were', () => {
    const words = '- [docs](https://x.dev) and ++this++\n- {c:#e11d48}red{/c}\n1. one\n2. two\nafter'
    expect(docToWords(wordsToDoc(words))).toBe(words)
  })

  it('should take a break within a paragraph as a new line', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'a' }, { type: 'hardBreak' }, { type: 'text', text: 'b' }],
        },
      ],
    }
    expect(docToWords(doc)).toBe('a\nb')
  })
})
