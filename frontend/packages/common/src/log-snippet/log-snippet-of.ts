import type { LogViewerLine } from '../log-viewer/log-viewer'
import type { LogSnippet, LogSource } from './log-snippet'
import { logRange } from './log-range'

/** Lines picked from a log, with where they came from, as they go to a chat: each with its number or time and the
 *  service that printed it, as the log showed them, and what was asked of them. */
export function logSnippetOf(source: LogSource, lines: readonly LogViewerLine[], note = ''): LogSnippet {
  const range = logRange(lines)
  return {
    ...source,
    key: `${source.key}:${range}`,
    range,
    ...(note.trim() ? { note: note.trim() } : {}),
    lines: lines.map((line) => [line.gutter, line.service && `${line.service} |`, line.text].filter(Boolean).join(' ')),
  }
}
