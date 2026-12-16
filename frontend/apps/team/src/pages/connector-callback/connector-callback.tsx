import { Plug } from 'lucide-react'
import { Center } from '@chakra-ui/react'
import { Button, EmptyState, Spinner, Text } from '@blacksmith/ui-kit'
import { useConnectorCallback } from './hooks/use-connector-callback'

/** Where a connector's service sends the browser back after signing in. */
export default function ConnectorCallbackPage() {
  const callback = useConnectorCallback()
  return (
    <Center minH="100vh" px="lg">
      {callback.error ? (
        <EmptyState
          icon={<Plug size={22} aria-hidden />}
          title="Not signed in"
          description={callback.error}
          action={
            <Button variant="secondary" onClick={callback.goHome}>
              Back to the app
            </Button>
          }
        />
      ) : (
        <Center flexDirection="column" gap="sm">
          <Spinner />
          <Text color="ink.muted">Finishing signing in…</Text>
        </Center>
      )}
    </Center>
  )
}
