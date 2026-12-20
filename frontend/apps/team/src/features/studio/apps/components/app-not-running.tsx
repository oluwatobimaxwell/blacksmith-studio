import { Center } from '@chakra-ui/react'
import { MessageSquare, TerminalSquare } from 'lucide-react'
import { Link as RouterLink } from 'react-router-dom'
import { Button, EmptyState, Text } from '@blacksmith/ui-kit'
import type { NotRunning } from '../utils/not-running-of'

interface Props extends Omit<NotRunning, 'chat'> {
  /** The chat it ran in, for that chat's owner; '' for anyone else. */
  chatHref: string
}

/** A dev install's tab while `blacksmith-apps dev` is not running: on its developer's computer, or in a chat whose
 *  machine is asleep, which the chat's owner can open. */
export function AppNotRunning({ name, developer, ranIn, chatHref }: Props) {
  const inChat = ranIn === 'chat'
  return (
    <Center h="full" bg="surface.canvas">
      <EmptyState
        icon={inChat ? <MessageSquare /> : <TerminalSquare />}
        title={`${name} is not running`}
        description={
          inChat ? (
            chatHref ? (
              'This app runs in one of your chats, and its machine is asleep. It starts again when the chat next works.'
            ) : (
              `This app runs in one of ${developer}'s chats, and its machine is asleep. It starts again when that chat next works.`
            )
          ) : (
            <>
              This app runs from {developer}'s machine. Run{' '}
              <Text as="span" variant="mono">
                blacksmith-apps dev
              </Text>{' '}
              there to open it.
            </>
          )
        }
        action={
          chatHref ? (
            <Button as={RouterLink} to={chatHref} variant="secondary">
              Open the chat
            </Button>
          ) : undefined
        }
      />
    </Center>
  )
}
