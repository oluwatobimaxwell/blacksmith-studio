import { ansiSegments, hasAnsi } from './ansi-segments'
import { terminalHighlight } from './terminal-highlight'
import type { TerminalSegment } from './terminal-segment'

/** A line of output as a terminal draws it: in the command's own colours when
 *  it gave any, and otherwise coloured the way a terminal would have. */
export function terminalLine(line: string): TerminalSegment[] {
  return hasAnsi(line) ? ansiSegments(line) : terminalHighlight(line)
}
