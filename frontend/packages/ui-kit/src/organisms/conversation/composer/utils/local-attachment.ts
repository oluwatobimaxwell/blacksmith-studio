import type { ConversationAttachment } from '../../types'
import type { InternalAttachment } from '../types'

/** A file not sent yet, as the attachment viewer reads one: its bytes at a local `url`. */
export function localAttachment(attachment: InternalAttachment, url: string): ConversationAttachment {
  const { file } = attachment
  return {
    id: attachment.id,
    name: file.name,
    contentType: file.type,
    size: file.size,
    url,
    previewUrl: attachment.previewUrl,
  }
}
