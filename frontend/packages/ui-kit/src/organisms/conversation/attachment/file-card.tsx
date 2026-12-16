import { FileTypeIcon } from '../../../molecules/file-type'
import { codeLanguageFor, formatBytes, type AttachmentKind } from './utils'
import type { ConversationAttachment } from '../types'
import { CardFrame } from './card-frame'

interface FileCardProps {
  attachment: ConversationAttachment
  kind: AttachmentKind
  /** Surface choice: paper sits against canvas-tinted bubbles, canvas
   *  against paper-tinted bubbles. */
  isOwn: boolean
}

/**
 * Compact card for non-image attachments — kind-icon tile, filename,
 * kind label + size. Used inside `AttachmentTile`.
 */
export function FileCard({ attachment, kind, isOwn }: FileCardProps) {
  const meta = [kindLabel(kind, attachment.name), formatBytes(attachment.size)].filter(Boolean).join(' · ')

  return (
    <CardFrame
      mark={<FileTypeIcon name={attachment.name} contentType={attachment.contentType} />}
      title={attachment.name}
      meta={meta}
      isOwn={isOwn}
    />
  )
}

function kindLabel(kind: AttachmentKind, name: string): string {
  if (kind === 'pdf') return 'PDF'
  if (kind === 'video') return 'Video'
  if (kind === 'audio') return 'Audio'
  if (kind === 'image') return 'Image'
  if (kind === 'html') return 'HTML'
  if (kind === 'markdown') return 'Markdown'
  if (kind === 'code') {
    const lang = codeLanguageFor(name)
    return lang ? capitalise(lang) : 'Code'
  }
  if (kind === 'text') return 'Text'
  return 'File'
}

function capitalise(s: string): string {
  if (!s) return s
  return s.charAt(0).toUpperCase() + s.slice(1)
}
