import type { LinesReference, PathReference } from './code-reference'

export interface ParsedMessage {
  paths: PathReference[]
  snippets: LinesReference[]
  /** The words, after what the message points at. */
  text: string
}

const PATH_TOKEN = /^@(\S*[./]\S*)$/
const LINES_HEADER = /^On `([^`]+)` lines? (\d+)(?:-(\d+))?(, before the change)?:$/
const FENCE_OPEN = /^(`{3,})\S*$/

function readPaths(line: string): PathReference[] | null {
  const tokens = line.trim().split(/\s+/)
  if (!line.trim() || !tokens.every((token) => PATH_TOKEN.test(token))) return null
  return tokens.map((token) => {
    const raw = token.slice(1)
    const isFolder = raw.endsWith('/')
    return { kind: 'path', path: isFolder ? raw.slice(0, -1) : raw, isFolder }
  })
}

/** The quoted lines that open a message at `at`, and where reading should carry on; null when none open there. */
function readSnippet(lines: readonly string[], at: number): { snippet: LinesReference; next: number } | null {
  const header = LINES_HEADER.exec(lines[at] ?? '')
  const fence = FENCE_OPEN.exec(lines[at + 1] ?? '')
  if (!header || !fence) return null
  const marker = fence[1] ?? '```'
  const close = lines.indexOf(marker, at + 2)
  if (close === -1) return null
  let next = close + 1
  const note: string[] = []
  for (let line = lines[next]; line?.startsWith('>'); line = lines[next]) {
    note.push(line.replace(/^> ?/, ''))
    next += 1
  }
  const start = Number(header[2])
  return {
    snippet: {
      kind: 'lines',
      path: header[1] ?? '',
      side: header[4] ? 'old' : 'new',
      start,
      end: header[3] ? Number(header[3]) : start,
      code: lines.slice(at + 2, close).join('\n'),
      note: note.join('\n'),
    },
    next,
  }
}

const skipBlank = (lines: readonly string[], at: number) => {
  let next = at
  while (next < lines.length && !lines[next]?.trim()) next += 1
  return next
}

/** A message as `formatMessage` wrote it: the files and lines it points at, and its words. A message that points at
 *  nothing comes back as words alone. */
export function parseMessage(body: string): ParsedMessage {
  const lines = body.split('\n')
  const paths = readPaths(lines[0] ?? '') ?? []
  let at = skipBlank(lines, paths.length > 0 ? 1 : 0)
  const snippets: LinesReference[] = []
  for (let read = readSnippet(lines, at); read; read = readSnippet(lines, at)) {
    snippets.push(read.snippet)
    at = skipBlank(lines, read.next)
  }
  return { paths, snippets, text: lines.slice(at).join('\n').trim() }
}
