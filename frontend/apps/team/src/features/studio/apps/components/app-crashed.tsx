import { Center, HStack, VStack } from '@chakra-ui/react'
import type { AppScreenError } from '@blacksmith/apps-sdk/protocol'
import { Button, EmptyState, ErrorDetails } from '@blacksmith/ui-kit'
import { RotateCw } from 'lucide-react'
import { AppMark } from '@/shared/components/app-mark'
import { enterMotion } from '@/shared/utils/enter-motion'
import type { AppIdentity } from '../utils/app-identity'

interface Props {
  crash: AppScreenError
  app: AppIdentity | null
  onReload: () => void
  /** Asks the chat's agent to fix it; only for someone who can edit the app. */
  onAskFix?: (crash: AppScreenError) => void
}

/** An app's tab once an error took its screen down: in its place, the app, that it stopped, the error it threw, and
 *  a way to start it again; for its developer, a way to ask the agent to fix it. */
export function AppCrashed({ crash, app, onReload, onAskFix }: Props) {
  return (
    <Center w="full" h="full" p="lg" role="alert" animation={enterMotion.rise}>
      <VStack spacing="md" w="full" maxW="440px">
        <EmptyState
          py={0}
          icon={app && <AppMark icon={app.icon} logoUrl={app.logoUrl} size="lg" />}
          title={`${app?.name ?? 'The app'} stopped working`}
          description="An error in its screen left it blank."
          action={
            <HStack spacing="sm">
              <Button variant="secondary" size="sm" leftIcon={<RotateCw size={14} />} onClick={onReload}>
                Reload
              </Button>
              {onAskFix && (
                <Button variant="primary" size="sm" onClick={() => onAskFix(crash)}>
                  Ask agent to fix
                </Button>
              )}
            </HStack>
          }
        />
        <ErrorDetails message={crash.message} stack={crash.stack} />
      </VStack>
    </Center>
  )
}
