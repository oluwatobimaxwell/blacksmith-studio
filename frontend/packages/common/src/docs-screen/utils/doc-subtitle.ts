import { fileTypeOf, formatBytes } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { docWhen } from './doc-when'
import { isUploadedFile } from './is-uploaded-file'

/** The line under a doc's title in a list or a grid: what it is (the file's type and size for an upload, the doc's
 *  kind for a written one), who made it, and when it last changed, or which sprint it waits for. */
export function docSubtitle(doc: ProjectDocument): string {
  const what = isUploadedFile(doc)
    ? [fileTypeOf(doc.original_name, doc.content_type).label, formatBytes(doc.size)]
    : [doc.kind_display]
  return [...what, doc.author?.name, docWhen(doc)].filter(Boolean).join(' · ')
}
