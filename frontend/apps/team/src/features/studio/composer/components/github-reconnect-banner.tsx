import { Alert, Flex, Text } from '@blacksmith/ui-kit'
import { ConnectGithubButton } from '@/shared/components/connect-github-button'
import { useGithubReconnect } from '../hooks/use-github-reconnect'

/** Over the composer while the developer's GitHub connection is gone: the teammate cannot open or update pull
 *  requests as them until they reconnect, and this says so before it gets that far. */
export function GithubReconnectBanner({ teammateName }: { teammateName: string }) {
  const { needsReconnect } = useGithubReconnect()
  if (!needsReconnect) return null
  return (
    <Alert intent="warning" borderRadius="lg" py="sm">
      <Flex align="center" justify="space-between" gap="md" w="full" wrap="wrap">
        <Text fontSize="13px" color="ink">
          Your GitHub connection has ended. {teammateName} cannot open or update pull requests as you until you
          reconnect.
        </Text>
        <ConnectGithubButton label="Reconnect GitHub" size="xs" />
      </Flex>
    </Alert>
  )
}
