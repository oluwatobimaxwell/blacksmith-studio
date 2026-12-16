import { parseUnifiedDiff } from './parse-unified-diff'

/** The lines a patch adds or rewrites, by their number in the file after the change. Empty for no patch. */
export function addedLines(patch: string | null | undefined): Set<number> {
  if (!patch) return new Set()
  return new Set(
    parseUnifiedDiff(patch).flatMap((line) => (line.kind === 'add' && line.newLine !== null ? [line.newLine] : [])),
  )
}
