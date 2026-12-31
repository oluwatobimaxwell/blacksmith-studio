import { Center, HStack } from '@chakra-ui/react'
import { MessageSquare, TerminalSquare } from 'lucide-react'
import { Link as RouterLink } from 'react-router-dom'
import { Button, EmptyState } from '@blacksmith/ui-kit'
import type { NotRunning } from '../utils/not-running-of'
import { notRunningCopy } from '../utils/not-running-copy'
import type { RunHere } from '../hooks/use-start-app-here'
import { StartAppHereButton } from './start-app-here-button'

interface Props extends Omit<NotRunning, 'chat' | 'sourceApp'> {
  /** Another chat it ran in, for that chat's owner; '' otherwise. */
  chatHref: string
  /** The chat it can be started in, this one, for its developer; null otherwise. */
  runHere: RunHere | null
}

/** A dev install's tab while `blacksmith-apps dev` is not running: its developer can run it in this chat, waking the
 *  chat when it has ended, and the owner of another chat it ran in can open that one. */
export function AppNotRunning({ name, developer, ranIn, chatHref, runHere }: Props) {
  return (
    <Center h="full" bg="surface.canvas">
      <EmptyState
        icon={ranIn === 'chat' ? <MessageSquare /> : <TerminalSquare />}
        title={`${name} is not running`}
        description={notRunningCopy({ developer, ranIn, canRunHere: !!runHere, isOwnChat: !!chatHref })}
        action={
          (runHere || chatHref) && (
            <HStack spacing="sm">
              {runHere && <StartAppHereButton runHere={runHere} />}
              {chatHref && (
                <Button as={RouterLink} to={chatHref} variant="secondary">
                  Open the chat
                </Button>
              )}
            </HStack>
          )
        }
      />
    </Center>
  )
}
