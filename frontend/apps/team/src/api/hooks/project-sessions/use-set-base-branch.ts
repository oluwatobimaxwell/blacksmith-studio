import { projectSessionsBaseBranchCreateMutation, useApiMutation, type ProjectSession } from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'
import { projectSessionsListsKeyPrefixes } from './session-keys'

/** The branch a chat's work starts from, chosen before its first push; '' for the repository's default. */
export function useSetBaseBranch(sessionId: string) {
  const mutation = useApiMutation({
    ...projectSessionsBaseBranchCreateMutation(),
    invalidateKeys: projectSessionsListsKeyPrefixes(),
  })
  return {
    isPending: mutation.isPending,
    choose: (baseBranch: string, callbacks?: Callbacks<ProjectSession>) =>
      mutation.mutate({ path: { id: sessionId }, body: { base_branch: baseBranch } }, callbacks),
  }
}
