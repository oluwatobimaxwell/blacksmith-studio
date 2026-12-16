import type { ConversationAttachment } from '@blacksmith/ui-kit'

/** A picture of a page, such as a note's screenshot or an element picked, as the chat's viewer takes a picture. */
export function notePictureAttachment(url: string, name = 'Design note screenshot.png'): ConversationAttachment {
  return { id: url, name, contentType: 'image/png', url }
}
