/**
 * Hand a blob to the browser as a saved file.
 *
 * App-wide rather than beside one feature: both share surfaces reach
 * for it, and the copy that lived next to the level card revoked the
 * object URL synchronously — which Safari has not finished reading by
 * the time `click()` returns, so the save silently produced nothing.
 * The deferred revoke below is the fix, and it only helps once there
 * is one copy of this to fix.
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
