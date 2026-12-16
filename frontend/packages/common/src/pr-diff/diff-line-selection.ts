import { parseUnifiedDiff } from './parse-unified-diff'

/** Lines picked in a diff: which side, a run of line numbers on it (inclusive), and their text. */
export interface DiffLineSelection {
  path: string
  /** `old` for lines as they were before the change, which is where removed lines live. */
  side: 'old' | 'new'
  start: number
  end: number
  code: string
}

/** The picked run of lines, read out of the file's patch. Lines the patch does not show are left out. */
export function diffLineSelection(
  path: string,
  patch: string,
  side: 'old' | 'new',
  from: number,
  to: number,
): DiffLineSelection {
  const start = Math.min(from, to)
  const end = Math.max(from, to)
  const code = parseUnifiedDiff(patch)
    .filter((line) => line.kind !== 'hunk')
    .filter((line) => {
      const number = side === 'old' ? line.oldLine : line.newLine
      return number != null && number >= start && number <= end
    })
    .map((line) => line.text)
    .join('\n')
  return { path, side, start, end, code }
}
