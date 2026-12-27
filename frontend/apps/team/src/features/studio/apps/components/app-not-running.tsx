import { Center, HStack } from '@chakra-ui/react'
import { MessageSquare, Play, TerminalSquare } from 'lucide-react'
import { Link as RouterLink } from 'react-router-dom'
import { Button, EmptyState } from '@blacksmith/ui-kit'
import type { NotRunning } from '../utils/not-running-of'
import { notRunningCopy } from '../utils/not-running-copy'

interface Props extends Omit<NotRunning, 'chat' | 'sourceApp'> {
  /** Another chat it ran in, for that chat's owner; '' otherwise. */
  chatHref: string
  /** Running it in this chat, for its developer; null otherwise. */
  runHere: { run: () => void; isStarting: boolean } | null
}

/** A dev install's tab while `blacksmith-apps dev` is not running: its developer can run it in this chat, and the owner
 *  of another chat it ran in can open that one. */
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
              {runHere && (
                <Button
                  variant="primary"
                  leftIcon={<Play size={14} aria-hidden />}
                  onClick={runHere.run}
                  isLoading={runHere.isStarting}
                >
                  Start app (dev)
                </Button>
              )}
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
