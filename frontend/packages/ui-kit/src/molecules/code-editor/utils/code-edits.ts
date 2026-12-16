/** A change to the code and where the selection lands after it. */
export interface CodeEdit {
  value: string
  start: number
  end: number
}

const INDENT = '  '
// A line ending in one of these opens a block, so the next line goes one step further in.
const OPENS_BLOCK = /[{[(:]\s*$/

function lineStartOf(value: string, at: number): number {
  return value.lastIndexOf('\n', at - 1) + 1
}

/** Every line the selection touches, changed by `edit`, with the selection kept on them. */
function editLines(value: string, start: number, end: number, edit: (line: string) => string): CodeEdit {
  const from = lineStartOf(value, start)
  // A selection that ends just after a line break stops on that line, not the next.
  const lineEnd = value.indexOf('\n', end > start ? end - 1 : end)
  const to = lineEnd === -1 ? value.length : lineEnd
  const lines = value.slice(from, to).split('\n')
  const changed = lines.map(edit)
  const firstShift = (changed[0] ?? '').length - (lines[0] ?? '').length
  const totalShift = changed.join('\n').length - (to - from)
  return {
    value: value.slice(0, from) + changed.join('\n') + value.slice(to),
    start: Math.max(from, start + firstShift),
    end: Math.max(from, end + totalShift),
  }
}

/** Tab: an indent at the cursor, or every selected line one step in. */
export function indentCode(value: string, start: number, end: number): CodeEdit {
  if (!value.slice(start, end).includes('\n')) {
    const at = start + INDENT.length
    return { value: value.slice(0, start) + INDENT + value.slice(end), start: at, end: at }
  }
  return editLines(value, start, end, (line) => INDENT + line)
}

/** Shift+Tab: every selected line one step out. */
export function outdentCode(value: string, start: number, end: number): CodeEdit {
  return editLines(value, start, end, (line) => line.replace(/^(\t| {1,2})/, ''))
}

/** Enter: a new line as far in as the one before it, one step further after a line that opens a block. */
export function newLineKeepingIndent(value: string, start: number, end: number): CodeEdit {
  const before = value.slice(lineStartOf(value, start), start)
  const indent = (before.match(/^[ \t]*/)?.[0] ?? '') + (OPENS_BLOCK.test(before) ? INDENT : '')
  const at = start + 1 + indent.length
  return { value: `${value.slice(0, start)}\n${indent}${value.slice(end)}`, start: at, end: at }
}
