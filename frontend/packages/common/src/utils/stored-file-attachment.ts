import type { ConversationAttachment } from '@blacksmith/ui-kit'

/** A file the server keeps, as the kit's attachment tile draws it. */
export interface StoredFile {
  id: string
  original_name: string
  content_type: string
  size: number
  url: string
}

export function storedFileAttachment(file: StoredFile): ConversationAttachment {
  return { id: file.id, name: file.original_name, contentType: file.content_type, size: file.size, url: file.url }
}
