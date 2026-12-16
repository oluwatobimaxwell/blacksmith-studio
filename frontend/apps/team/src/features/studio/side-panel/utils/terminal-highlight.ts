import { logLineTone } from './log-line-tone'
import type { TerminalColor, TerminalSegment } from './terminal-segment'

/** Whole lines a terminal would colour by what they are. */
const DIFF_ADDED = /^\+(?!\+\+)/
const DIFF_REMOVED = /^-(?!--)/
const DIFF_HUNK = /^@@ .* @@/
const DIFF_HEADER = /^(diff --git |index [0-9a-f]+\.\.|\+\+\+ |--- )/
const BRANCH = /^## (\S+?)(\.\.\.(\S+))?( \[.*\])?$/
const STATUS = /^([ MADRCU?!]{2}) (.+)$/

/** Words within a line. */
const TOKENS = new RegExp(
  [
    /(?<hash>\b[0-9a-f]{7,40}\b)/.source,
    /(?<url>https?:\/\/[^\s)]+)/.source,
    /(?<path>(?:\.{0,2}\/)?(?:[\w@.-]+\/)+[\w@.-]+\.\w+(?::\d+(?::\d+)?)?)/.source,
    /(?<pass>\b(?:PASS(?:ED)?|passed|OK)\b|✓|✔)/.source,
    /(?<fail>\b(?:FAIL(?:ED)?|failed|ERROR|Error)\b|✗|✕)/.source,
  ].join('|'),
  'g',
)

const TOKEN_COLOR: Record<string, TerminalColor> = {
  hash: 'yellow',
  url: 'cyan',
  path: 'blue',
  pass: 'green',
  fail: 'red',
}

const STATUS_COLOR = (code: string): TerminalColor =>
  code.includes('?') || code.includes('D') ? 'red' : code[0] !== ' ' ? 'green' : 'red'

/**
 * A line the command left plain, coloured the way a terminal would have
 * shown it: a diff's lines, git's branch and status, then hashes, paths,
 * links and test results within any other line. A line that reads as an
 * error or a warning keeps that tone for the rest of its words.
 */
export function terminalHighlight(line: string): TerminalSegment[] {
  if (DIFF_HEADER.test(line)) return [{ text: line, bold: true }]
  if (DIFF_HUNK.test(line)) return [{ text: line, color: 'cyan' }]
  if (DIFF_ADDED.test(line)) return [{ text: line, color: 'green' }]
  if (DIFF_REMOVED.test(line)) return [{ text: line, color: 'red' }]

  const branch = line.match(BRANCH)
  if (branch) {
    return [
      { text: '## ', dim: true },
      { text: branch[1]!, color: 'green' },
      ...(branch[2]
        ? [
            { text: '...', dim: true },
            { text: branch[3]!, color: 'red' as const },
          ]
        : []),
      ...(branch[4] ? [{ text: branch[4], color: 'yellow' as const }] : []),
    ]
  }
  const status = line.match(STATUS)
  if (status && /^[ MADRCU?!]{2}$/.test(status[1]!) && status[1] !== '  ') {
    return [{ text: status[1]!, color: STATUS_COLOR(status[1]!) }, { text: ` ${status[2]}` }]
  }
  return tokens(line, toneColor(logLineTone(line)))
}

function toneColor(tone: ReturnType<typeof logLineTone>): TerminalColor | undefined {
  return tone === 'error' ? 'red' : tone === 'warning' ? 'yellow' : undefined
}

function tokens(line: string, base: TerminalColor | undefined): TerminalSegment[] {
  const segments: TerminalSegment[] = []
  let at = 0
  for (const match of line.matchAll(TOKENS)) {
    const [name] = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined) ?? []
    if (!name) continue
    if (match.index! > at) segments.push({ text: line.slice(at, match.index), color: base })
    segments.push({ text: match[0], color: TOKEN_COLOR[name], bold: name === 'fail' || name === 'pass' })
    at = match.index! + match[0].length
  }
  if (at < line.length) segments.push({ text: line.slice(at), color: base })
  return segments.length ? segments : [{ text: line, color: base }]
}
