import { Center } from '@chakra-ui/react'
import { MessageSquare, TerminalSquare } from 'lucide-react'
import { Link as RouterLink } from 'react-router-dom'
import { Button, EmptyState, Text } from '@blacksmith/ui-kit'
import type { NotRunning } from '../utils/not-running-of'

interface Props extends Omit<NotRunning, 'chat'> {
  chatHref: string
}

/** A dev install's tab while `blacksmith-apps dev` is not running: on its developer's computer, or in a chat whose
 *  machine is asleep, which the chat's owner can open. */
export function AppNotRunning({ name, developer, ranIn, chatHref }: Props) {
  return (
    <Center h="full" bg="surface.canvas">
      {ranIn === 'computer' ? (
        <EmptyState
          icon={<TerminalSquare />}
          title={`${name} is not running`}
          description={
            <>
              This app runs from {developer}'s machine. Run{' '}
              <Text as="span" variant="mono">
                blacksmith-apps dev
              </Text>{' '}
              there to open it.
            </>
          }
        />
      ) : (
        <EmptyState
          icon={<MessageSquare />}
          title={`${name} is not running`}
          description={
            ranIn === 'your-chat'
              ? 'This app runs in one of your chats, and its machine is asleep. It starts again when the chat next works.'
              : `This app runs in one of ${developer}'s chats, and its machine is asleep. It starts again when that chat next works.`
          }
          action={
            chatHref ? (
              <Button as={RouterLink} to={chatHref} variant="secondary">
                Open the chat
              </Button>
            ) : undefined
          }
        />
      )}
    </Center>
  )
}
