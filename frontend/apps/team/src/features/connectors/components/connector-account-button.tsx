import { Button } from '@blacksmith/ui-kit'
import type { ConnectorAccountActions } from '../hooks'

interface Props {
  connector: { id: string; name: string }
  isConnected: boolean
  account: ConnectorAccountActions
}

/** Connect your own account to a connector its members sign in to, or sign out of it. */
export function ConnectorAccountButton({ connector, isConnected, account }: Props) {
  const isBusy = account.busyId === connector.id
  return isConnected ? (
    <Button
      size="xs"
      variant="subtle"
      isLoading={isBusy}
      onClick={() => account.disconnect(connector.id)}
      aria-label={`Sign out of ${connector.name}`}
    >
      Sign out
    </Button>
  ) : (
    <Button
      size="xs"
      variant="soft"
      isLoading={isBusy}
      onClick={() => account.connect(connector.id)}
      aria-label={`Connect ${connector.name}`}
    >
      Connect
    </Button>
  )
}
