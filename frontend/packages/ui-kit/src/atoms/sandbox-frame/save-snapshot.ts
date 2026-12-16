import type { CanvasSnapshot } from './use-canvas-snapshot'

/** The file a snapshot is saved as: the view's title as a slug, the
 *  version past the first, and the format the frame managed. */
export function snapshotFilename(title: string, version: number | undefined, format: CanvasSnapshot['format']): string {
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'view'
  const suffix = version !== undefined && version > 1 ? `-v${version}` : ''
  return `${slug}${suffix}.${format}`
}

/**
 * The image as bytes, or null if the URL is not the `data:` image
 * `readSnapshot` already checked it to be.
 */
export function snapshotBlob(snapshot: CanvasSnapshot): Blob | null {
  const comma = snapshot.dataUrl.indexOf(',')
  if (comma < 0) return null
  const header = snapshot.dataUrl.slice(5, comma)
  const payload = snapshot.dataUrl.slice(comma + 1)
  const [mime, ...params] = header.split(';')
  try {
    if (params.includes('base64')) {
      const binary = atob(payload)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
      return new Blob([bytes], { type: mime })
    }
    return new Blob([decodeURIComponent(payload)], { type: mime })
  } catch {
    return null
  }
}

/** How long a saved picture's object URL stays valid after the click.
 *  Long enough for a slow phone to start the download. */
const REVOKE_AFTER_MS = 30_000

/**
 * Hands the picture to the reader as a file.
 *
 * An anchor with `download` rather than opening the URL: the image
 * came from an untrusted document, and a download is the one thing a
 * `data:` URL can be asked to do that never runs it. The anchor gets
 * an object URL of the bytes rather than the data URL itself — a
 * phone browser saves a blob where it would open a data URL in a tab,
 * and a multi-megabyte string is not something to hang on an element.
 */
export function saveSnapshot(snapshot: CanvasSnapshot, title: string, version?: number): void {
  const blob = snapshotBlob(snapshot)
  const canUseObjectUrl = blob !== null && typeof URL.createObjectURL === 'function'
  const href = canUseObjectUrl ? URL.createObjectURL(blob) : snapshot.dataUrl

  const anchor = document.createElement('a')
  anchor.href = href
  anchor.download = snapshotFilename(title, version, snapshot.format)
  anchor.rel = 'noopener'
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  if (canUseObjectUrl) {
    setTimeout(() => URL.revokeObjectURL(href), REVOKE_AFTER_MS)
  }
}
