import { chatOwnerId, type ChatTarget } from '@/api/hooks/chat'
import { useAttachmentList } from '@/stores'
import { composerListId } from '../utils/composer-list-id'

/** Things the next message hands on, of one kind (`name`), kept with the draft so a reload keeps them. */
export function useComposerList<T extends { key: string }>(target: ChatTarget, name: string) {
  return useAttachmentList<T>(composerListId(chatOwnerId(target), name))
}
