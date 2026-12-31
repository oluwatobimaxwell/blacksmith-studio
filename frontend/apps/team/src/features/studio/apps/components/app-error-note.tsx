import { HStack } from '@chakra-ui/react'
import type { AppScreenError } from '@blacksmith/apps-sdk/protocol'
import { Button, IconButton, Text } from '@blacksmith/ui-kit'
import { CircleAlert, X } from 'lucide-react'
import { enterMotion } from '@/shared/utils/enter-motion'
import type { AppIdentity } from '../utils/app-identity'

interface Props {
  app: AppIdentity | null
  error: AppScreenError
  onAskFix: (error: AppScreenError) => void
  onDismiss: () => void
}

/** A quiet note over an app's screen, for its developer, when one of its pages hit an error the app shows its own
 *  page for: what it was, and a way to ask the agent to fix it. */
export function AppErrorNote({ app, error, onAskFix, onDismiss }: Props) {
  return (
    <HStack
      position="absolute"
      top="sm"
      left="50%"
      transform="translateX(-50%)"
      zIndex={1}
      maxW="calc(100% - 32px)"
      spacing="sm"
      pl="sm"
      pr="4px"
      py="4px"
      bg="surface.raised"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="lg"
      boxShadow="md"
      role="status"
      animation={enterMotion.rise}
    >
      <CircleAlert size={14} color="var(--chakra-colors-danger)" aria-hidden />
      <Text fontSize="sm" color="ink" noOfLines={1} title={error.message}>
        {app?.name ?? 'The app'} hit an error:{' '}
        <Text as="span" color="ink.muted">
          {error.message}
        </Text>
      </Text>
      <Button size="xs" variant="secondary" flexShrink={0} onClick={() => onAskFix(error)}>
        Ask agent to fix
      </Button>
      <IconButton aria-label="Dismiss" icon={<X size={14} />} size="xs" variant="subtle" onClick={onDismiss} />
    </HStack>
  )
}
