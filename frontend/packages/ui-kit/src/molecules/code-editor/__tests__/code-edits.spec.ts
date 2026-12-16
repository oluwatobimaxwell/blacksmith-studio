import { describe, expect, it } from 'vitest'
import { indentCode, newLineKeepingIndent, outdentCode } from '../utils/code-edits'

describe('code edits', () => {
  it('should put an indent at the cursor, and move every selected line in and out', () => {
    expect(indentCode('ab', 1, 1)).toEqual({ value: 'a  b', start: 3, end: 3 })

    const code = 'one\ntwo\nthree'
    const indented = indentCode(code, 0, 7)
    expect(indented.value).toBe('  one\n  two\nthree')
    expect(outdentCode(indented.value, indented.start, indented.end).value).toBe(code)
  })

  it('should start a new line as far in as the last, and one step further after a line that opens a block', () => {
    expect(newLineKeepingIndent('  x = 1', 7, 7)).toEqual({ value: '  x = 1\n  ', start: 10, end: 10 })
    expect(newLineKeepingIndent('function f() {', 14, 14).value).toBe('function f() {\n  ')
    expect(newLineKeepingIndent('web:', 4, 4).value).toBe('web:\n  ')
  })
})
