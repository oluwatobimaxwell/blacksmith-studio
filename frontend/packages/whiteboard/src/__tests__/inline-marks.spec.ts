import { describe, expect, it } from 'vitest'
import { isAllMarked, markedLine, markedRuns, toggledMark, type MarkedRun } from '../elements/shared/inline-marks'

describe('markedRuns', () => {
  it('should read bold, italic, struck and code runs', () => {
    expect(markedRuns('**Users** in *Postgres* via `pg`, ~~not~~ _yet_')).toEqual([
      { text: 'Users', bold: true },
      { text: ' in ' },
      { text: 'Postgres', italic: true },
      { text: ' via ' },
      { text: 'pg', code: true },
      { text: ', ' },
      { text: 'not', strike: true },
      { text: ' ' },
      { text: 'yet', italic: true },
    ])
  })

  it('should read marks inside marks', () => {
    expect(markedRuns('**a *b***')).toEqual([
      { text: 'a ', bold: true },
      { text: 'b', bold: true, italic: true },
    ])
    expect(markedRuns('***both***')).toEqual([{ text: 'both', bold: true, italic: true }])
  })

  it('should leave stray marks and names with underscores as typed', () => {
    expect(markedRuns('a ** b')).toEqual([{ text: 'a ** b' }])
    expect(markedRuns('user_id and post_id')).toEqual([{ text: 'user_id and post_id' }])
  })
})

describe('markedRuns with values', () => {
  it('should read underlines, links and colours, nested in other marks', () => {
    expect(markedRuns('++under++ [**docs**](https://x.dev) {c:#e11d48}red{/c}')).toEqual([
      { text: 'under', underline: true },
      { text: ' ' },
      { text: 'docs', link: 'https://x.dev', bold: true },
      { text: ' ' },
      { text: 'red', color: '#e11d48' },
    ])
  })
})

describe('markedLine', () => {
  const lines: MarkedRun[][] = [
    [
      { text: 'a', bold: true },
      { text: 'b', bold: true, italic: true },
    ],
    [
      { text: 'a', bold: true, italic: true },
      { text: 'b', italic: true },
    ],
    [{ text: 'plain ' }, { text: 'struck code', strike: true }, { text: ' ' }, { text: 'x', code: true }],
    [{ text: 'half', bold: true }, { text: 'word' }],
    [
      { text: 'see ' },
      { text: 'the docs', link: 'https://x.dev', underline: true },
      { text: ' ' },
      { text: 'now', color: 'blue' },
    ],
    [
      { text: 'a', color: 'pink', bold: true },
      { text: 'b', color: 'pink' },
    ],
  ]

  it.each(lines)('should write runs that read back the same', (...runs) => {
    expect(markedRuns(markedLine(runs))).toEqual(runs)
  })

  it('should keep spaces at a mark edge outside it', () => {
    expect(markedLine([{ text: 'say ' }, { text: 'hello ', bold: true }, { text: 'now' }])).toBe('say **hello** now')
  })
})

describe('toggledMark', () => {
  it('should put a mark on all the words, or take it off when they all carry it', () => {
    expect(toggledMark('Users', 'bold')).toBe('**Users**')
    expect(toggledMark('**Users**', 'bold')).toBe('Users')
    expect(toggledMark('**Users** and more', 'bold')).toBe('**Users and more**')
    expect(toggledMark('**Users**', 'italic')).toBe('***Users***')
    expect(isAllMarked('**a**\n**b**', 'bold')).toBe(true)
  })
})
