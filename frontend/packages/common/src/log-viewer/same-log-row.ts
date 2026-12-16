import type { LogViewerLine } from './log-viewer'

interface RowProps {
  line: LogViewerLine
  gutterW: string
  serviceW?: string
  index: number
  isPicked?: boolean
  onPress?: (index: number, extend: boolean) => void
  onEnter?: (index: number) => void
}

/** Whether a log row would draw the same as before: its line's text, gutter and service, its widths, its place and
 *  whether it is picked. */
export function sameLogRow(before: RowProps, after: RowProps): boolean {
  return (
    before.line.text === after.line.text &&
    before.line.gutter === after.line.gutter &&
    before.line.service === after.line.service &&
    before.gutterW === after.gutterW &&
    before.serviceW === after.serviceW &&
    before.index === after.index &&
    before.isPicked === after.isPicked &&
    before.onPress === after.onPress &&
    before.onEnter === after.onEnter
  )
}
