import { RefreshCw } from 'lucide-react'
import { Button, Flex, Text } from '@blacksmith/ui-kit'
import type { BranchSyncState } from '../../hooks/use-branch-sync'
import { BRANCH_SYNC_TONE_COLOR } from '../../utils/branch-sync-copy'

/** Under the branch, when the machine and GitHub differ: how, and syncing them where they can be. Nothing while they
 *  are in step. */
export function BranchSyncNote({ sync }: { sync: BranchSyncState }) {
  const copy = sync.copy
  if (!copy || copy.tone === 'ok') return null
  return (
    <Flex align="center" gap="sm" px="md" py="sm" minW={0} bg="surface.subtle">
      <Text fontSize="12px" color={BRANCH_SYNC_TONE_COLOR[copy.tone]} flex={1} minW={0}>
        {copy.text}
      </Text>
      {sync.canSync && (
        <Button
          variant="secondary"
          size="xs"
          leftIcon={<RefreshCw size={12} aria-hidden />}
          isLoading={sync.isSyncing}
          loadingText="Syncing"
          onClick={sync.sync}
        >
          Sync
        </Button>
      )}
    </Flex>
  )
}
