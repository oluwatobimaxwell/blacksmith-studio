import { File, type LucideIcon } from 'lucide-react'
import { fileTypeOf } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { artifactMark, isUploadedFile } from '@blacksmith/common/docs-screen'

/** What an artifact is, over its card's picture, so a row mixed with tickets reads: its type in its colour, or an
 *  upload's file type in grey. */
export function docCardKind(doc: ProjectDocument): { icon: LucideIcon; label: string; color: string } {
  if (isUploadedFile(doc))
    return { icon: File, label: fileTypeOf(doc.original_name, doc.content_type).label, color: 'ink.muted' }
  const { icon, label, color } = artifactMark(doc.format)
  return { icon, label, color }
}
