import {
  File,
  FileArchive,
  FileAudio,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Presentation,
  type LucideIcon,
} from 'lucide-react'
import { fileTypeOf, type FileTypeKey } from './file-type'
import { IconTile, type IconTileProps } from './icon-tile'

const ICONS: Record<FileTypeKey, LucideIcon> = {
  pdf: FileText,
  doc: FileText,
  sheet: FileSpreadsheet,
  slides: Presentation,
  image: FileImage,
  video: FileVideo,
  audio: FileAudio,
  code: FileCode,
  text: FileText,
  archive: FileArchive,
  other: File,
}

export interface FileTypeIconProps extends Omit<IconTileProps, 'icon' | 'color'> {
  name: string
  contentType?: string
}

/** A file's kind at a glance: its glyph on a tile tinted the kind's colour, so a PDF reads as one before its name. */
export function FileTypeIcon({ name, contentType, ...rest }: FileTypeIconProps) {
  const type = fileTypeOf(name, contentType)
  return <IconTile icon={ICONS[type.key]} color={type.color} {...rest} />
}
