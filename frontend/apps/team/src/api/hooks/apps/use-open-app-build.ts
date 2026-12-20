import { organizationsAppsBuildsChatsCreateMutation, useApiMutation } from '@blacksmith/api'
import { projectSessionsListsKeyPrefixes } from '../project-sessions/session-keys'

/** A new code chat on one of the workspace's apps; answers with the chat. */
export function useOpenAppBuild() {
  return useApiMutation({
    ...organizationsAppsBuildsChatsCreateMutation(),
    invalidateKeys: projectSessionsListsKeyPrefixes(),
  })
}
