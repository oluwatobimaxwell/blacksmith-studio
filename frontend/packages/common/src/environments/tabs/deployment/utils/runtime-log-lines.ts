import { logLineParts } from '../../../../log-viewer/log-line-parts'
import { serviceColor } from '../../../../log-viewer/log-colors'
import type { LogViewerLine } from '../../../../log-viewer/log-viewer'
import { logLineService } from './log-line-service'

/** A running deploy's log lines as the viewer shows them: when each was printed, the service that printed it in its
 *  colour, and what it printed. A line that names neither keeps its number. */
export function runtimeLogLines(all: string[], services: string[]): LogViewerLine[] {
  return all.map((text, index) => {
    const parts = logLineParts(text)
    const service = logLineService(text, services)
    return {
      gutter: parts.time || String(index + 1),
      text: parts.message,
      service: service || parts.container || undefined,
      serviceColor: serviceColor(service, services),
    }
  })
}
