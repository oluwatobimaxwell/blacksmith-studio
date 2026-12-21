import { SquarePen } from 'lucide-react'
import { IconButton, Tooltip } from '@blacksmith/ui-kit'
import type { PlainChatPanel } from '../hooks/use-plain-chat-panel'

/** Shows the project's new plain chat, made on its first message. */
export function NewPlainChatButton({ panel }: { panel: PlainChatPanel }) {
  return (
    <Tooltip label="New chat">
      <IconButton
        aria-label="New chat"
        icon={<SquarePen size={15} aria-hidden />}
        variant="subtle"
        size="sm"
        onClick={panel.startNew}
      />
    </Tooltip>
  )
}
