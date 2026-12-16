import type { LogViewerLine } from './log-viewer'

/** Console output with each line's number in the gutter. */
export function numberedLines(lines: string[]): LogViewerLine[] {
  return lines.map((text, index) => ({ gutter: String(index + 1), text }))
}
