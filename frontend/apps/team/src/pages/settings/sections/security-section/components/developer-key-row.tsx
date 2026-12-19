import { Button, Flex, ListRow, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common/utils'
import type { DeveloperKey } from '@blacksmith/api'

interface DeveloperKeyRowProps {
  developerKey: DeveloperKey
  isRevoking: boolean
  onRevoke: () => void
}

export function DeveloperKeyRow({ developerKey, isRevoking, onRevoke }: DeveloperKeyRowProps) {
  const used = developerKey.last_used_at ? `used ${formatRelativeTime(developerKey.last_used_at)}` : 'never used'

  return (
    <ListRow isInteractive={false}>
      <Flex align="center" justify="space-between" gap="md">
        <Flex direction="column" gap="xs" minW={0}>
          <Text fontSize="14px" color="ink" fontWeight={500} noOfLines={1}>
            {developerKey.name}
          </Text>
          <Text fontSize="12.5px" color="ink.muted" noOfLines={1}>
            {developerKey.workspace.name}, signed in {formatRelativeTime(developerKey.created_at)}, {used}
          </Text>
        </Flex>
        <Button variant="subtle" size="sm" onClick={onRevoke} isLoading={isRevoking}>
          Revoke
        </Button>
      </Flex>
    </ListRow>
  )
}
