import pluralize from 'pluralize'
import { ArrowLeft } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { IconButton, Tooltip } from '@blacksmith/ui-kit'
import type { PlainChatPanel } from '../hooks/use-plain-chat-panel'
import { NewPlainChatButton } from './new-plain-chat-button'
import { PanelHeaderTitle } from './panel-header-title'

/** Over the chat history in the panel: back to the chat shown, and starting a new one. */
export function PlainChatHistoryHeader({ panel }: { panel: PlainChatPanel }) {
  return (
    <HStack spacing="sm" minW={0} flex={1}>
      <Tooltip label="Back to the chat">
        <IconButton
          aria-label="Back to the chat"
          icon={<ArrowLeft size={15} aria-hidden />}
          variant="subtle"
          size="sm"
          onClick={panel.history.onClose}
        />
      </Tooltip>
      <PanelHeaderTitle title="Your chats" caption={pluralize('chat', panel.chats.length, true)} />
      <NewPlainChatButton panel={panel} />
    </HStack>
  )
}
