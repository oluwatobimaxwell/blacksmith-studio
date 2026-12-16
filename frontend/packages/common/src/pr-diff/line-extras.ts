import type { ReviewFinding } from '@blacksmith/api'
import type { DiffThreads } from './diff-threads'

/** What is drawn under one line: the reviewer's findings on it, and whether a thread of the reader's is on it too. */
export interface LineExtras {
  findings: ReviewFinding[]
  thread: boolean
}

type ByLine = Record<string, { data: LineExtras }>

const withThreads = (lines: readonly number[], into: ByLine): ByLine => {
  const out = { ...into }
  for (const line of lines) {
    const key = String(line)
    out[key] = { data: { findings: out[key]?.data.findings ?? [], thread: true } }
  }
  return out
}

/** The diff's lines with something under them, on each side: the findings, which are on the new version, and the
 *  threads, on either. */
export function lineExtras(findings: Record<string, { data: ReviewFinding[] }>, threads?: DiffThreads | null) {
  const newFile: ByLine = Object.fromEntries(
    Object.entries(findings).map(([line, { data }]) => [line, { data: { findings: data, thread: false } }]),
  )
  if (!threads) return { newFile }
  return { newFile: withThreads(threads.lines.new, newFile), oldFile: withThreads(threads.lines.old, {}) }
}
