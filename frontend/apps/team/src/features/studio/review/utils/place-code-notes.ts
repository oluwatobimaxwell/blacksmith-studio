import type { CodeNote, TaskPrFile } from '@blacksmith/api'
import { parseUnifiedDiff, type DiffSide } from '@blacksmith/common'

/** Where a comment sits in a file's diff: under its last line, on its side. */
export const codeNoteSpot = (side: DiffSide, line: number) => `${side}:${line}`

/** A file's lines as its diff shows them, by side and number: read once, for every comment on it. */
export type DiffLines = Record<DiffSide, Map<number, string>>

export function diffLinesOf(file: TaskPrFile): DiffLines {
  const lines: DiffLines = { old: new Map(), new: new Map() }
  for (const line of file.patch ? parseUnifiedDiff(file.patch) : []) {
    if (line.kind === 'hunk') continue
    if (line.oldLine != null) lines.old.set(line.oldLine, line.text)
    if (line.newLine != null) lines.new.set(line.newLine, line.text)
  }
  return lines
}

/** Whether a comment's lines still read as they did when it was written, in the change as it is now. A comment on a
 *  file the change no longer touches is outdated too. */
export function isCurrentCodeNote(note: CodeNote, lines: DiffLines | undefined): boolean {
  if (!lines) return false
  const shown: string[] = []
  for (let number = note.start_line; number <= note.end_line; number += 1) {
    const text = lines[note.side].get(number)
    if (text != null) shown.push(text)
  }
  return shown.join('\n') === note.quote
}

export interface PlacedCodeNotes {
  lines: { old: number[]; new: number[] }
  /** The comments at each spot (`codeNoteSpot`), oldest first. */
  bySpot: Record<string, CodeNote[]>
}

/** The file's comments that are still current, each under its last line; null when it has none. */
export function placeCodeNotes(file: TaskPrFile, notes: readonly CodeNote[]): PlacedCodeNotes | null {
  const mine = notes.filter((note) => note.path === file.path)
  if (!mine.length || !file.patch) return null
  const lines = diffLinesOf(file)
  const placed: PlacedCodeNotes = { lines: { old: [], new: [] }, bySpot: {} }
  for (const note of mine) {
    if (!isCurrentCodeNote(note, lines)) continue
    const spot = codeNoteSpot(note.side, note.end_line)
    if (!placed.bySpot[spot]) placed.lines[note.side].push(note.end_line)
    placed.bySpot[spot] = [...(placed.bySpot[spot] ?? []), note]
  }
  return placed.lines.old.length || placed.lines.new.length ? placed : null
}
