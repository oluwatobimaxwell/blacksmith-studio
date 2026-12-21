import { projectSessionsCreateMutation, useApiMutation, type ProjectSession } from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'
import { projectSessionsListsKeyPrefixes } from './session-keys'
import type { SessionKind } from './session-kind'

interface Start {
  /** The plain chat it is started from. */
  originChatId?: string | null
  /** The id the studio showed it with before it was made; a retry with it finds the same chat. */
  id?: string
  /** The branch its work starts from, chosen before it was made. */
  baseBranch?: string
  /** The Studio apps it works on too, chosen before it was made. */
  appIds?: string[]
}

/** A new, empty chat on the project, remembering the plain chat it is started from when one is named; the open session
 *  of the last one ends. */
export function useStartProjectSession(projectId: string, kind: SessionKind) {
  const mutation = useApiMutation({
    ...projectSessionsCreateMutation(),
    invalidateKeys: projectSessionsListsKeyPrefixes(),
  })
  return {
    ...mutation,
    start: ({ originChatId = null, id, baseBranch, appIds }: Start, callbacks?: Callbacks<ProjectSession>) =>
      mutation.mutate(
        { body: { project: projectId, kind, origin_conversation: originChatId, id, base_branch: baseBranch, apps: appIds } },
        callbacks,
      ),
  }
}
