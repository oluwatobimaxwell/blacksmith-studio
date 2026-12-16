import { describe, expect, it } from 'vitest'
import { parseUnifiedDiff } from '../parse-unified-diff'

const PATCH = [
  '@@ -10,4 +10,5 @@ function mint() {',
  ' const ttl = 900',
  '-  return sign(ttl)',
  '+  const capped = Math.min(ttl, MAX)',
  '+  return sign(capped)',
  ' }',
].join('\n')

describe('parseUnifiedDiff', () => {
  it('should number both sides from the hunk header', () => {
    // The gutter is the point: a walkthrough is a conversation about
    // specific lines, and without numbers there is nothing to point at.
    const rows = parseUnifiedDiff(PATCH).filter((r) => r.kind !== 'hunk')

    expect(rows.map((r) => [r.oldLine, r.newLine])).toEqual([
      [10, 10],
      [11, null],
      [null, 11],
      [null, 12],
      [12, 13],
    ])
  })

  it('should strip the marker out of the text', () => {
    // It lives in its own column. Left in, it indents every line by
    // one and rides along in anything copied out of the pane.
    const added = parseUnifiedDiff(PATCH).find((r) => r.kind === 'add')

    expect(added?.text).toBe('  const capped = Math.min(ttl, MAX)')
  })

  it('should keep the hunk heading for orientation', () => {
    const first = parseUnifiedDiff(PATCH)[0]

    expect(first?.kind).toBe('hunk')
    expect(first?.text).toBe('function mint() {')
  })

  it('should not mistake a file header for a change', () => {
    // `+++` and `---` open a diff. Read a character at a time they
    // look like an addition and a removal of nothing.
    const rows = parseUnifiedDiff('--- a/src/app.ts\n+++ b/src/app.ts\n@@ -1 +1 @@\n-old\n+new')
    const numbered = rows.filter((r) => r.kind !== 'hunk' && r.kind !== 'context')

    expect(numbered).toHaveLength(2)
    expect(numbered.map((r) => r.text)).toEqual(['old', 'new'])
  })

  it('should not count the no-newline note as a line', () => {
    const rows = parseUnifiedDiff('@@ -1 +1 @@\n-old\n\\ No newline at end of file\n+new')

    expect(rows.filter((r) => r.text.includes('No newline'))).toHaveLength(0)
  })

  it('should renumber across a second hunk', () => {
    const rows = parseUnifiedDiff('@@ -1,1 +1,1 @@\n a\n@@ -40,1 +41,1 @@\n b').filter((r) => r.kind === 'context')

    expect(rows.map((r) => r.newLine)).toEqual([1, 41])
  })
})
