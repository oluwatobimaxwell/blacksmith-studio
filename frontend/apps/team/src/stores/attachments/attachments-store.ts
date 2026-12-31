import { createKeptStore } from '../persistence'
import { ATTACHMENTS_KEY } from './attachments-key'
import { takeLegacyAttachments } from './legacy-attachments'

export interface AttachmentsState {
  /** What waits above each chat's box to go with its next message, one list a kind, by the list's id (the chat and the
   *  kind); an empty list has no entry. */
  lists: Record<string, readonly unknown[]>
}

/** What each chat's next message carries, kept between visits in one place; lists kept the old way, one key a list,
 *  carried in once. Read through `useAttachments`, changed through `attachmentActions`; not exported past the folder,
 *  so nothing subscribes to all of it. The storage is flushed by the tests. */
export const { useStore: useAttachmentsStore, storage: attachmentsStorage } = createKeptStore<AttachmentsState>({
  name: ATTACHMENTS_KEY,
  initial: { lists: takeLegacyAttachments() },
})
