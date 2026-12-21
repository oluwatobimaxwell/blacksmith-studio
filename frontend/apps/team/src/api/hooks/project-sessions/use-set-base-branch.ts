import { projectSessionsBaseBranchCreateMutation, useApiMutation } from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'
import { newChatActions } from '@/stores'
import { projectSessionsListsKeyPrefixes } from './session-keys'

/** The branch a chat's work starts from, chosen before its first push; '' for the repository's default. A new chat's
 *  is held with it until its first message makes it. */
export function useSetBaseBranch(sessionId: string) {
  const mutation = useApiMutation({
    ...projectSessionsBaseBranchCreateMutation(),
    invalidateKeys: projectSessionsListsKeyPrefixes(),
  })
  return {
    isPending: mutation.isPending,
    choose: (baseBranch: string, callbacks?: Callbacks<void>) => {
      if (!newChatActions.unmade(sessionId))
        return mutation.mutate({ path: { id: sessionId }, body: { base_branch: baseBranch } }, {
          onSuccess: () => callbacks?.onSuccess?.(),
          onError: callbacks?.onError,
        })
      newChatActions.setBase(sessionId, baseBranch)
      callbacks?.onSuccess?.()
    },
  }
}
