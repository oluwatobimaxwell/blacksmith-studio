/**
 * The backend used to embed an uploaded file's whole body into the
 * message it was sent with, wrapped in `<file name="…">…</file>` so the
 * model would read it. Those blocks are written for the model, not for
 * a reader — rendering one puts an entire markdown file inside the
 * user's own chat bubble and, on a long file, locks the tab up parsing
 * it. The attachment chip already says what was shared.
 *
 * New messages no longer carry them. This keeps rows written before
 * that change readable.
 */

const OPENING = '<file '
const CLOSING = '</file>'

/**
 * `text` with any inlined file bodies removed. Returns an empty string
 * when the block held nothing else, so the caller can drop it.
 *
 * One pass with `indexOf`, not a regex: a lazy match across the body
 * rescans the rest of the text for every opening tag, which a long
 * message full of them turns into a stall. A block whose closing tag
 * never made it (a write interrupted mid-body) is cut from its opening
 * tag, so the body still can't reach the renderer.
 */
export function stripInlinedFiles(text: string): string {
  if (!text.includes(OPENING)) return text
  let kept = ''
  let from = 0
  for (let start = text.indexOf(OPENING); start !== -1; start = text.indexOf(OPENING, from)) {
    kept += text.slice(from, start)
    const end = text.indexOf(CLOSING, start)
    if (end === -1) return kept.trim()
    from = end + CLOSING.length
  }
  return (kept + text.slice(from)).trim()
}
