import { describe, expect, it } from 'vitest'
import type { ReviewFinding, TaskPrFile } from '@blacksmith/api'
import { placeNotes } from '../place-notes'

const FILE = {
  path: 'api/views.py',
  status: 'modified',
  patch: '@@ -10,2 +10,3 @@\n context\n+added\n-removed\n tail',
} as TaskPrFile

function finding(over: Partial<ReviewFinding>): ReviewFinding {
  return { file: 'api/views.py', summary: 's', ...over }
}

describe('placeNotes', () => {
  it('should put a note on the new line it names', () => {
    const placed = placeNotes(FILE, [finding({ line: 11 })])

    expect(Object.keys(placed.byLine)).toEqual(['11'])
    expect(placed.loose).toEqual([])
  })

  it('should gather notes on the same line together', () => {
    const placed = placeNotes(FILE, [finding({ line: 11, summary: 'a' }), finding({ line: 11, summary: 'b' })])

    expect(placed.byLine['11']?.data.map((note) => note.summary)).toEqual(['a', 'b'])
  })

  it('should keep a note on a line the diff does not show', () => {
    expect(placeNotes(FILE, [finding({ line: 400 })]).loose).toHaveLength(1)
  })

  it('should ignore notes on other files', () => {
    const placed = placeNotes(FILE, [finding({ file: 'api/models.py', line: 11 })])

    expect(placed.byLine).toEqual({})
    expect(placed.loose).toEqual([])
  })
})
