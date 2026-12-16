import type { TerminalColor, TerminalSegment } from './terminal-segment'

/** A select-graphic-rendition code: the only escape that colours text. */
const SGR = /\u001b\[([0-9;]*)m/g

const BASIC: TerminalColor[] = ['gray', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white']

/** Whether the line carries any colour codes of its own. */
export function hasAnsi(line: string): boolean {
  return line.includes('\u001b[')
}

/** A line the command coloured itself, as the runs of text each colour covers. */
export function ansiSegments(line: string): TerminalSegment[] {
  const segments: TerminalSegment[] = []
  let style: Omit<TerminalSegment, 'text'> = {}
  let at = 0
  for (const match of line.matchAll(SGR)) {
    if (match.index! > at) segments.push({ text: line.slice(at, match.index), ...style })
    style = applied(style, match[1] ?? '')
    at = match.index! + match[0].length
  }
  if (at < line.length) segments.push({ text: line.slice(at), ...style })
  return segments
}

function applied(style: Omit<TerminalSegment, 'text'>, codes: string): Omit<TerminalSegment, 'text'> {
  let next = { ...style }
  for (const code of (codes || '0').split(';').map(Number)) {
    if (code === 0) next = {}
    else if (code === 1) next.bold = true
    else if (code === 2) next.dim = true
    else if (code === 22) next = { ...next, bold: false, dim: false }
    else if (code === 39) next.color = undefined
    else if (code >= 30 && code <= 37) next.color = BASIC[code - 30]
    else if (code >= 90 && code <= 97) next.color = BASIC[code - 90]
  }
  return next
}
