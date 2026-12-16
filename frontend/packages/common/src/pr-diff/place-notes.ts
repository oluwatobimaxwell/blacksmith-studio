import type { ReviewFinding, TaskPrFile } from '@blacksmith/api'
import { parseUnifiedDiff } from './parse-unified-diff'

export interface PlacedNotes {
  /** On the line they name, in the new version of the file. */
  byLine: Record<string, { data: ReviewFinding[] }>
  /** Naming a line the diff does not show, or none at all. */
  loose: ReviewFinding[]
}

/** The reviewer's notes on one file, each on its line where the diff shows that line. */
export function placeNotes(file: TaskPrFile, findings: readonly ReviewFinding[]): PlacedNotes {
  const shown = new Set(
    (file.patch ? parseUnifiedDiff(file.patch) : [])
      .map((line) => line.newLine)
      .filter((line): line is number => line != null),
  )
  const placed: PlacedNotes = { byLine: {}, loose: [] }
  for (const finding of findings) {
    if (finding.file !== file.path) continue
    const line = finding.line ?? 0
    if (!shown.has(line)) {
      placed.loose.push(finding)
      continue
    }
    const key = String(line)
    placed.byLine[key] = { data: [...(placed.byLine[key]?.data ?? []), finding] }
  }
  return placed
}
