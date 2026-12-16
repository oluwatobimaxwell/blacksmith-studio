import type { LogSnippet } from './log-snippet'

const HEAD = 'Log lines'
const SEPARATOR = ' · '
const FENCE_OPEN = '```log'
const FENCE_CLOSE = '```'
/** Before each line of a snippet's note, between its head and its lines. */
const NOTE = '> '

const headOf = (snippet: LogSnippet): string =>
  [HEAD, snippet.title, snippet.where, snippet.range, snippet.ids].join(SEPARATOR)

const noteOf = (snippet: LogSnippet): string[] =>
  snippet.note?.trim()
    ? snippet.note
        .trim()
        .split('\n')
        .map((line) => `${NOTE}${line}`)
    : []

const blockOf = (snippet: LogSnippet): string =>
  [headOf(snippet), ...noteOf(snippet), FENCE_OPEN, ...snippet.lines, FENCE_CLOSE].join('\n')

/** A message handing log lines to the chat: what the developer wrote, then each snippet under a line saying which log
 *  it is from, of what, which lines, and the ids the log tools take, with what was asked of it quoted, so the agent knows where to read on. */
export function logsMessage(snippets: readonly LogSnippet[], text: string): string {
  return [text.trim(), ...snippets.map(blockOf)].filter(Boolean).join('\n\n')
}

function readHead(line: string): Omit<LogSnippet, 'key' | 'lines'> | null {
  const [head, title = '', where = '', range = '', ...ids] = line.split(SEPARATOR)
  return head === HEAD && title && range ? { title, where, range, ids: ids.join(SEPARATOR) } : null
}

/** The log lines a message handed over, as `logsMessage` wrote them, and the words around them. A message that hands
 *  over none comes back as it was. */
export function logsInMessage(text: string): { logs: LogSnippet[]; text: string } {
  const lines = text.split('\n')
  const logs: LogSnippet[] = []
  const kept: string[] = []
  for (let at = 0; at < lines.length; at += 1) {
    const head = readHead(lines[at] ?? '')
    let open = at + 1
    while (head && lines[open]?.startsWith(NOTE)) open += 1
    const close = head && lines[open] === FENCE_OPEN ? lines.indexOf(FENCE_CLOSE, open + 1) : -1
    if (!head || close === -1) {
      kept.push(lines[at] ?? '')
      continue
    }
    const note = lines
      .slice(at + 1, open)
      .map((line) => line.slice(NOTE.length))
      .join('\n')
    logs.push({
      ...head,
      key: `${head.title}:${head.where}:${head.range}`,
      lines: lines.slice(open + 1, close),
      ...(note ? { note } : {}),
    })
    at = close
  }
  if (!logs.length) return { logs, text }
  return {
    logs,
    text: kept
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
  }
}
