import { Center, VStack } from '@chakra-ui/react'
import { Heading, Text } from '@blacksmith/ui-kit'
import { SetupAccountLine } from './components/setup-account-line'
import { WorkspaceSetupForm } from './components/workspace-setup-form'
import { useRequestedKind, useWorkspaceSetupForm } from './hooks'
import type { CreatedWorkspace } from './types'

interface Props {
  /** Where the new workspace opens, in the host app's routes. */
  onCreated: (workspace: CreatedWorkspace) => void
}

/**
 * The first thing a new account sees when no invite brought it here:
 * what its first workspace is for. Everything else waits until it has
 * one. A link from the website or the other app can pre-pick the kind
 * (`?kind=school`); otherwise it starts on this app's first kind.
 * Signing out is the way out, since there is nowhere else to go yet.
 */
export function WorkspaceSetupPage({ onCreated }: Props) {
  const initialKind = useRequestedKind()
  const setup = useWorkspaceSetupForm({ initialKind, onCreated })

  return (
    <Center minH="100vh" px="md" py="xl">
      <VStack align="stretch" spacing="lg" w="full" maxW="480px">
        <VStack align="flex-start" spacing="xs">
          <Heading as="h1" size="lg">
            Set up your workspace
          </Heading>
          <Text variant="muted">{setup.asksKind && 'What is it for? '}You can make more workspaces later.</Text>
        </VStack>
        <WorkspaceSetupForm setup={setup} submitLabel="Continue" />
        <SetupAccountLine />
      </VStack>
    </Center>
  )
}
