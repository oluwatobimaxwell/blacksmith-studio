/** How a file can be shown: a PDF in the browser's reader, an image as it is, or neither. */
export type FileKind = 'pdf' | 'image' | 'other'

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'svg'])

/** The kind of a file from the extension on its name or address, ignoring any query string. */
export function fileKind(nameOrUrl: string): FileKind {
  const path = nameOrUrl.split(/[?#]/)[0] ?? ''
  const extension = path.slice(path.lastIndexOf('.') + 1).toLowerCase()
  if (extension === 'pdf') return 'pdf'
  return IMAGE_EXTENSIONS.has(extension) ? 'image' : 'other'
}
