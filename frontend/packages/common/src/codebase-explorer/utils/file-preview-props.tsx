import { FilePreview } from '../components/file-preview'
import { opensRenderedFor, previewKindOf } from './preview-kind'

/**
 * The rendered form of a file, for the ones that have one, as the file
 * shell takes it.
 *
 * Most files have none — the source of a `.py` is the `.py` — so this
 * answers with nothing and the footer grows no switch. See
 * `previewKindOf` for which kinds do, and why the list is closed.
 */
export function filePreviewProps(path: string, content: string) {
  const kind = previewKindOf(path)
  if (!kind) return {}
  return {
    preview: <FilePreview kind={kind} path={path} content={content} />,
    defaultView: opensRenderedFor(kind) ? ('preview' as const) : ('code' as const),
  }
}
