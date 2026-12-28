import { projectSessionsPreviewShotsRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** A screenshot an agent took in the chat, with an address to open it; nothing to read without a chat or a shot. A
 *  shot no case took is swept after a while, and then reads as an error. */
export function usePreviewShot(sessionId: string | null, shotId: string) {
  return useApiQuery({
    ...projectSessionsPreviewShotsRetrieveOptions({ path: { id: sessionId ?? '', shot_id: shotId } }),
    enabled: Boolean(sessionId && shotId),
    retry: false,
  })
}
