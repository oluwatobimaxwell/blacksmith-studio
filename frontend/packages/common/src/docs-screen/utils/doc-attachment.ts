import type { ConversationAttachment } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'

/** An uploaded doc's file, in the shape the kit's file viewer opens. */
export function docAttachment(doc: ProjectDocument): ConversationAttachment {
  return { id: doc.id, name: doc.original_name, contentType: doc.content_type, size: doc.size, url: doc.file_url }
}
