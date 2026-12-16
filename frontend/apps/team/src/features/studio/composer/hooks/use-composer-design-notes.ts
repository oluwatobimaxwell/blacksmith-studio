import type { DesignNote } from '@blacksmith/api'
import { useChatDesignReview, type ChatTarget } from '@/api/hooks/chat'
import { useComposerNotes } from './use-composer-notes'

const NO_NOTES: DesignNote[] = []
const useDesignNotes = (target: ChatTarget, options: { enabled: boolean }) =>
  useChatDesignReview(target, options).state?.notes ?? NO_NOTES

/** The design notes the next message passes on. */
export function useComposerDesignNotes(target: ChatTarget) {
  const { notes, add, remove, clear } = useComposerNotes(target, 'design-notes', useDesignNotes)
  return { designNotes: notes, addDesignNotes: add, removeDesignNote: remove, clearDesignNotes: clear }
}
