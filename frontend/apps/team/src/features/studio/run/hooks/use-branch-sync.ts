import { useState } from 'react'
import type { BranchSync } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useSyncChatBranch, type ChatTarget } from '@/api/hooks/chat'
import { useLiveBranchSync } from '@/api/ws-v2'
import { branchSyncCopy } from '../utils/branch-sync-copy'

/** The ticket's or the chat's machine against its branch on GitHub, and bringing them in step. A sync runs on a worker, so it is
 *  under way until the reading it was asked from is replaced by the next one the channel sends. */
export function useBranchSync({
  projectId,
  target,
  canSync,
}: {
  projectId: string
  target: ChatTarget
  canSync: boolean
}) {
  const sync = useLiveBranchSync(projectId, target)
  const mutation = useSyncChatBranch(target)
  const toast = useToast()
  const [syncedFrom, setSyncedFrom] = useState<BranchSync | null | undefined>(undefined)
  const copy = branchSyncCopy(sync)
  return {
    copy,
    branch: sync?.branch ?? '',
    canSync: canSync && Boolean(copy?.canSync),
    isSyncing: mutation.isPending || (syncedFrom !== undefined && syncedFrom === sync),
    sync: () =>
      mutation.mutate(undefined, {
        onSuccess: () => setSyncedFrom(sync),
        onError: (error) => toast({ intent: 'danger', title: 'Could not sync', description: error.message }),
      }),
  }
}

export type BranchSyncState = ReturnType<typeof useBranchSync>
