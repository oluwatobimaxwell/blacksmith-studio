export type DiffLineKind = 'add' | 'remove' | 'context' | 'hunk'

export interface DiffLine {
  kind: DiffLineKind
  /** The line itself, with the `+`/`-`/space marker stripped. The
   *  marker is rendered in its own column, so leaving it in the text
   *  would indent every line by one and put it into anything copied
   *  out of here. */
  text: string
  /** Position in the file before the change. Null on an added line and
   *  on a hunk header. */
  oldLine: number | null
  /** Position after the change. Null on a removed line. */
  newLine: number | null
}

/** `@@ -12,7 +12,9 @@ optional section heading` */
const HUNK = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)$/

/**
 * A unified diff, read into rows that can carry line numbers.
 *
 * Line numbers are the reason this exists. A walkthrough is a
 * conversation about specific code — "why did you bound it there" —
 * and without a gutter the apprentice has nothing to point at and no
 * way to follow a reference back into their own file.
 *
 * Only `@@` headers move the counters. Everything else advances one
 * side, the other, or both, which is what makes the two columns line
 * up with the file on disk.
 */
export function parseUnifiedDiff(patch: string): DiffLine[] {
  const rows: DiffLine[] = []
  let oldLine = 0
  let newLine = 0
  let started = false

  for (const raw of patch.split('\n')) {
    // `--- a/file` and `+++ b/file` open a diff, and read a character
    // at a time they look like a removal and an addition. They only
    // ever appear before the first hunk — inside one, `+---` is a
    // markdown rule somebody added — so position is what tells them
    // apart, not the prefix.
    if (!started && (raw.startsWith('--- ') || raw.startsWith('+++ '))) {
      continue
    }

    const hunk = HUNK.exec(raw)
    if (hunk) {
      started = true
      oldLine = Number(hunk[1])
      newLine = Number(hunk[3])
      rows.push({
        kind: 'hunk',
        text: (hunk[5] || '').trim(),
        oldLine: null,
        newLine: null,
      })
      continue
    }

    // GitHub's "\ No newline at end of file" is a note about the line
    // above, not a line of the file. It belongs to neither side.
    if (raw.startsWith('\\')) continue

    if (raw.startsWith('+')) {
      rows.push({
        kind: 'add',
        text: raw.slice(1),
        oldLine: null,
        newLine: newLine++,
      })
      continue
    }
    if (raw.startsWith('-')) {
      rows.push({
        kind: 'remove',
        text: raw.slice(1),
        oldLine: oldLine++,
        newLine: null,
      })
      continue
    }

    // Context. A trailing empty string from the final newline is not a
    // line of the file either.
    if (raw === '' && rows.length > 0) continue
    rows.push({
      kind: 'context',
      text: raw.startsWith(' ') ? raw.slice(1) : raw,
      oldLine: oldLine++,
      newLine: newLine++,
    })
  }

  return rows
}
