import { describe, expect, it } from 'vitest'
import { wordLines, writtenLine } from '../elements/shared/word-lines'

describe('wordLines', () => {
  it('should read bulleted and numbered lines, counting each numbered run from one', () => {
    expect(wordLines('- a\n1. b\n7. c\nplain\n3. d')).toEqual([
      { list: 'bullet', words: 'a' },
      { list: 'ordered', words: 'b', number: 1 },
      { list: 'ordered', words: 'c', number: 2 },
      { words: 'plain' },
      { list: 'ordered', words: 'd', number: 1 },
    ])
  })

  it('should write a line back with its marker', () => {
    expect(writtenLine({ list: 'bullet', words: 'a' })).toBe('- a')
    expect(writtenLine({ list: 'ordered', words: 'b' }, 2)).toBe('2. b')
  })
})
