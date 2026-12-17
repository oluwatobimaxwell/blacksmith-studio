import { Alert, Button, Flex, Skeleton } from '@blacksmith/ui-kit'
import type { DeleteAccount } from '../hooks/use-delete-account'

/** In place of the reasons while they load, or when they could not be read, with the way to try again. */
export function LeaveReasonsState({ account }: { account: DeleteAccount }) {
  if (account.reasonsState === 'loading') {
    return (
      <Flex direction="column" gap="sm" aria-label="Loading the reasons">
        {[0, 1, 2, 3].map((row) => (
          <Skeleton key={row} h="18px" w="60%" borderRadius="sm" />
        ))}
      </Flex>
    )
  }
  return (
    <Alert intent="danger" title="We couldn't load the reasons">
      <Flex direction="column" align="start" gap="sm">
        Check your connection, then try again.
        <Button variant="secondary" size="sm" onClick={account.retryReasons}>
          Try again
        </Button>
      </Flex>
    </Alert>
  )
}
