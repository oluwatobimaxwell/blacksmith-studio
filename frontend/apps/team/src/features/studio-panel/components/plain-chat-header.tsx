import { History, SquareTerminal } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { Button, IconButton, Tooltip } from '@blacksmith/ui-kit'
import { THE_AGENT } from '@/shared/utils/the-agent'
import type { PlainChatPanel } from '../hooks/use-plain-chat-panel'
import { NewPlainChatButton } from './new-plain-chat-button'
import { PanelHeaderTitle } from './panel-header-title'

/** Over a plain chat: the way to the person's other chats, what this one is about, and going to the studio with it or
 *  starting another. */
export function PlainChatHeader({ panel }: { panel: PlainChatPanel }) {
  return (
    <HStack spacing="sm" minW={0} flex={1}>
      <Tooltip label="Your chats">
        <IconButton
          aria-label="Your chats"
          icon={<History size={15} aria-hidden />}
          variant="subtle"
          size="sm"
          onClick={panel.history.onOpen}
        />
      </Tooltip>
      <PanelHeaderTitle title={panel.chat?.title || 'New chat'} caption={`With the ${THE_AGENT.name.toLowerCase()}`} />
      <HStack spacing="xs" flexShrink={0}>
        <Button
          variant="soft"
          size="sm"
          leftIcon={<SquareTerminal size={14} aria-hidden />}
          isLoading={panel.studio.isGoing}
          isDisabled={!panel.chat}
          onClick={() => panel.studio.go()}
        >
          Studio
        </Button>
        <NewPlainChatButton panel={panel} />
      </HStack>
    </HStack>
  )
}
