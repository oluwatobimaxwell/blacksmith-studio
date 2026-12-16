import { Wrench } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import { useDesignNotesChat } from '../design-notes/design-notes-chat-context'

/** Puts the skill that has the teammate find out why the preview can't be shown, fix it and deploy in the composer beside the page, to send; nothing
 *  where the reader cannot chat. */
export function FixPreviewButton() {
  const chat = useDesignNotesChat()
  if (!chat) return null
  return (
    <Button variant="primary" size="sm" leftIcon={<Wrench size={14} aria-hidden />} onClick={chat.fixPreview}>
      Fix with {chat.teammate.name}
    </Button>
  )
}
