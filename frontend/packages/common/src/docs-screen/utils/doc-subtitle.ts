import { fileTypeOf, formatBytes } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { formatRelativeTime } from './format-last-read'
import { isUploadedFile } from './is-uploaded-file'

/** The line under a doc's title in a list or a grid: what it is (the file's type and size for an upload, the doc's
 *  kind for a written one), who made it, and when it last changed, or which sprint it waits for. */
export function docSubtitle(doc: ProjectDocument): string {
  const what = isUploadedFile(doc)
    ? [fileTypeOf(doc.original_name, doc.content_type).label, formatBytes(doc.size)]
    : [doc.kind_display]
  const updated = formatRelativeTime(doc.updated_at)
  const when = doc.is_upcoming && doc.sprint ? `For Sprint ${doc.sprint.number}` : updated && `updated ${updated}`
  return [...what, doc.author?.name, when].filter(Boolean).join(' · ')
}
