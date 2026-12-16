/** The colours a terminal names, drawn from `TERMINAL_COLORS`. */
export type TerminalColor = 'red' | 'green' | 'yellow' | 'blue' | 'magenta' | 'cyan' | 'white' | 'gray'

/** A run of a line in one style. */
export interface TerminalSegment {
  text: string
  color?: TerminalColor
  bold?: boolean
  dim?: boolean
}
