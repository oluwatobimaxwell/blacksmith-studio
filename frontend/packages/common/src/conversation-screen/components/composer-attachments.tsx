import { FileText, Image as ImageIcon, Paperclip } from 'lucide-react'
import type { ComposerAttachmentOption } from '@blacksmith/ui-kit'

/**
 * Attachment menu surfaced by the chat composer's `+` button.
 * Defined once here so every chat surface that uses
 * `ConversationScreen` gets the same picker presets — image / doc /
 * any file.
 */
export const COMPOSER_ATTACHMENT_OPTIONS: ComposerAttachmentOption[] = [
  {
    id: 'image',
    label: 'Image',
    icon: <ImageIcon size={14} />,
    accept: 'image/*',
  },
  {
    id: 'document',
    label: 'Document',
    icon: <FileText size={14} />,
    accept:
      'application/pdf,application/msword,' +
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document,' +
      'text/plain,text/markdown',
  },
  {
    id: 'any',
    label: 'Any file',
    icon: <Paperclip size={14} />,
  },
]
