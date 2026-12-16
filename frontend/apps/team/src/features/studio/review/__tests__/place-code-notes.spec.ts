import { describe, expect, it } from 'vitest'
import type { CodeNote, TaskPrFile } from '@blacksmith/api'
import { diffLinesOf, isCurrentCodeNote, placeCodeNotes } from '../utils/place-code-notes'

const FILE = {
  path: 'src/api.py',
  patch: '@@ -1,3 +1,3 @@\n def get():\n-    pass\n+    raise\n return',
} as TaskPrFile

const note = (over: Partial<CodeNote>) =>
  ({
    id: 'n',
    path: 'src/api.py',
    start_line: 1,
    end_line: 2,
    side: 'new',
    quote: 'def get():\n    raise',
    ...over,
  }) as CodeNote

describe('placeCodeNotes', () => {
  it('should put a current comment under its last line, on its side', () => {
    const placed = placeCodeNotes(FILE, [
      note({ id: 'a' }),
      note({ id: 'b', side: 'old', start_line: 2, end_line: 2, quote: '    pass' }),
    ])

    expect(placed?.lines).toEqual({ new: [2], old: [2] })
    expect(placed?.bySpot['new:2']?.map((each) => each.id)).toEqual(['a'])
    expect(placed?.bySpot['old:2']?.map((each) => each.id)).toEqual(['b'])
  })

  it('should leave out a comment whose lines read differently now, or that is on another file', () => {
    expect(placeCodeNotes(FILE, [note({ quote: 'def get():\n    pass' }), note({ path: 'other.py' })])).toBeNull()
  })
})

describe('isCurrentCodeNote', () => {
  it('should call a comment outdated once its file leaves the change', () => {
    expect(isCurrentCodeNote(note({}), diffLinesOf(FILE))).toBe(true)
    expect(isCurrentCodeNote(note({}), undefined)).toBe(false)
  })
})
