import type { DesignNoteStateEnum } from '@blacksmith/api'
import { useMoveDesignNote, type ChatTarget } from '@/api/hooks/chat'

/** Moving one of a ticket's or a chat's design notes on, as the Design page and the overview both do. */
export function useDesignNoteMove(target: ChatTarget) {
  const move = useMoveDesignNote(target)
  return (noteId: string, next: DesignNoteStateEnum) => move.mutate({ noteId, state: next })
}
