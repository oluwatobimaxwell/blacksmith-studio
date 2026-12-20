import {
  organizationsAppsBuildsCreateMutation,
  organizationsAppsBuildsListQueryKey,
  useApiMutation,
} from '@blacksmith/api'
import { projectSessionsListsKeyPrefixes } from '../project-sessions/session-keys'

/** A new app made in a project, with a code chat there building it; answers with the chat. */
export function useStartAppBuild(workspaceId: string) {
  return useApiMutation({
    ...organizationsAppsBuildsCreateMutation(),
    invalidateKeys: [
      organizationsAppsBuildsListQueryKey({ path: { org_id: workspaceId } }),
      ...projectSessionsListsKeyPrefixes(),
    ],
  })
}
