import { createKeptStore } from '../persistence'
import { DRAFTS_KEY } from './drafts-key'
import { takeLegacyDrafts } from './legacy-drafts'

export interface DraftsState {
  /** Each chat's message being written, by the chat's id; a chat with nothing written has no entry. */
  drafts: Record<string, string>
}

/** The messages being written, one a chat, kept between visits; drafts kept the old way, one key a chat, carried in
 *  once. Read through `useDraft`, changed through `draftActions`; not exported past the folder, so nothing subscribes
 *  to all of it. The storage is flushed by the tests. */
export const { useStore: useDraftsStore, storage: draftsStorage } = createKeptStore<DraftsState>({
  name: DRAFTS_KEY,
  initial: { drafts: takeLegacyDrafts() },
})
