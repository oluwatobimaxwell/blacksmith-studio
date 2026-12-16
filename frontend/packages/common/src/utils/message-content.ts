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

const FILE_BLOCK = /<file\s+name="[^"]*">[\s\S]*?<\/file>/g

/**
 * `text` with any inlined file bodies removed. Returns an empty string
 * when the block held nothing else, so the caller can drop it.
 */
export function stripInlinedFiles(text: string): string {
  if (!text.includes('<file ')) return text
  const stripped = text.replace(FILE_BLOCK, '')
  // A block whose closing tag never made it (a write interrupted
  // mid-body) won't match the pair. Cut from the opening tag so the
  // body still can't reach the renderer.
  const dangling = stripped.indexOf('<file ')
  return (dangling === -1 ? stripped : stripped.slice(0, dangling)).trim()
}
