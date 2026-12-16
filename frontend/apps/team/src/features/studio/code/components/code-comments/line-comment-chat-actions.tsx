import { CornerDownLeft, Send } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { Button } from '@blacksmith/ui-kit'

interface Props {
  teammateName: string
  onSend: () => void
  onAttach: () => void
}

/** Beside Comment, for whoever chats with the teammate: ask it about the lines now, or keep them for the next message. */
export function LineCommentChatActions({ teammateName, onSend, onAttach }: Props) {
  return (
    <HStack spacing="xs">
      <Button size="sm" variant="subtle" leftIcon={<Send size={13} aria-hidden />} onClick={onSend}>
        Send to {teammateName}
      </Button>
      <Button size="sm" variant="subtle" leftIcon={<CornerDownLeft size={14} aria-hidden />} onClick={onAttach}>
        Add to message
      </Button>
    </HStack>
  )
}
