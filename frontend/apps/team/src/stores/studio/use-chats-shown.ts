import { useStudioStore } from './studio-store'

/** Whether the chats run down the studio's left, as last asked; null for the screen's own choice. */
export function useChatsShown(): boolean | null {
  return useStudioStore((state) => state.chats)
}
