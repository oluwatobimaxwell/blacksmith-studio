export type LogTokenKind =
  | 'step'
  | 'level-error'
  | 'level-warn'
  | 'level-info'
  | 'level-debug'
  | 'method'
  | 'status-ok'
  | 'status-redirect'
  | 'status-client'
  | 'status-server'
  | 'url'
  | 'plain'

export interface LogToken {
  text: string
  kind: LogTokenKind
}

/** The parts of a line worth a colour, in the order they are tried: a build step and its time at the start ("#9
 *  24.30"), a level, an HTTP method or status, an address or path. Numbers and quoted strings stay plain: coloured,
 *  every version and size in a build log lights up. */
const PARTS = new RegExp(
  [
    String.raw`(?<step>^#\d+(?:\s+\d+\.\d+)?)`,
    String.raw`(?<error>\b(?:ERROR|ERR|FATAL|CRITICAL|Traceback|Exception)\b)`,
    String.raw`(?<warn>\b(?:WARN|WARNING|DEPRECATED)\b)`,
    String.raw`(?<info>\b(?:INFO|NOTICE|LOG)\b)`,
    String.raw`(?<debug>\b(?:DEBUG|TRACE)\b)`,
    String.raw`(?<method>\b(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b)`,
    String.raw`(?<status>(?<=\s|^|")[1-5]\d{2}(?=\s|$|\s+[A-Z]))`,
    String.raw`(?<url>\bhttps?:\/\/[^\s"']+|(?<=\s)\/[\w./%?=&-]*)`,
  ].join('|'),
  'g',
)

function statusKind(code: string): LogTokenKind {
  if (code.startsWith('5')) return 'status-server'
  if (code.startsWith('4')) return 'status-client'
  return code.startsWith('3') ? 'status-redirect' : 'status-ok'
}

function kindOf(groups: Record<string, string | undefined>): LogTokenKind {
  if (groups.step) return 'step'
  if (groups.error) return 'level-error'
  if (groups.warn) return 'level-warn'
  if (groups.info) return 'level-info'
  if (groups.debug) return 'level-debug'
  if (groups.method) return 'method'
  if (groups.status) return statusKind(groups.status)
  return 'url'
}

/** A log message cut into the parts a reader's eye goes to, each with what it is, and the plain text between. */
export function logTokens(message: string): LogToken[] {
  const tokens: LogToken[] = []
  let at = 0
  for (const match of message.matchAll(PARTS)) {
    const index = match.index ?? 0
    if (index > at) tokens.push({ text: message.slice(at, index), kind: 'plain' })
    tokens.push({ text: match[0], kind: kindOf(match.groups ?? {}) })
    at = index + match[0].length
  }
  if (at < message.length) tokens.push({ text: message.slice(at), kind: 'plain' })
  return tokens
}
