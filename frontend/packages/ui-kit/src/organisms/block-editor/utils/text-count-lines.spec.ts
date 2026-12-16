import { describe, expect, it } from 'vitest'
import { textCountLines } from './text-count-lines'

describe('textCountLines', () => {
  it("should give the doc's words and characters when nothing is selected", () => {
    expect(textCountLines({ words: 1757, characters: 10049, selectedWords: 0, selectedCharacters: 0 })).toEqual([
      `${(1757).toLocaleString()} words`,
      `${(10049).toLocaleString()} characters`,
    ])
  })

  it("should give the selection's share of them when there is one", () => {
    expect(textCountLines({ words: 161, characters: 905, selectedWords: 1, selectedCharacters: 5 })).toEqual([
      '1 of 161 words selected',
      '5 of 905 characters',
    ])
  })
})
