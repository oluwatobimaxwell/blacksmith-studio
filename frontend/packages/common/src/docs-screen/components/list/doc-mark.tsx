import { BookOpen, NotebookPen, Target, type LucideIcon } from 'lucide-react'
import { FileTypeIcon, IconTile, type IconTileProps, type IconTileSize } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { artifactMark } from '../../utils/artifact-mark'
import { isUploadedFile } from '../../utils/is-uploaded-file'

const ICON_BY_KIND: Record<string, LucideIcon> = {
  design_note: NotebookPen,
  reference: BookOpen,
  executive_summary: BookOpen,
  journey: BookOpen,
  goals: Target,
}

interface Props {
  doc: ProjectDocument
  size?: IconTileSize
  /** The glyph alone, in grey, with no tile. */
  isPlain?: boolean
}

const PLAIN: Partial<IconTileProps> = { color: 'ink.muted', bg: 'transparent', boxSize: '20px' }

/** What an artifact is at a glance: an uploaded file's type, tinted as files are, or its own type's glyph in its colour,
 *  a written doc showing its kind. */
export function DocMark({ doc, size = 'sm', isPlain = false }: Props) {
  const plain = isPlain ? PLAIN : undefined
  if (isUploadedFile(doc))
    return <FileTypeIcon name={doc.original_name} contentType={doc.content_type} size={size} {...plain} />
  const mark = artifactMark(doc.format)
  const icon = doc.format === 'doc' ? (ICON_BY_KIND[doc.kind] ?? mark.icon) : mark.icon
  return <IconTile icon={icon} color={mark.color} size={size} {...plain} />
}
