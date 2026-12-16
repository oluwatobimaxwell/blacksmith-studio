import { chatOwnerId, type ChatTarget } from '@/api/hooks/chat'
import { useKeptList } from '@/shared/hooks'

/** Things the next message hands on, of one kind (`name`), kept with the draft so a reload keeps them. */
export function useComposerList<T extends { key: string }>(target: ChatTarget, name: string) {
  return useKeptList<T>(`studio:${chatOwnerId(target)}:${name}`)
}
