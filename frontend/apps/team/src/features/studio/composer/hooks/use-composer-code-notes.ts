import { useChatCodeReview, type ChatTarget } from '@/api/hooks/chat'
import { useComposerNotes } from './use-composer-notes'

const useCodeNotes = (target: ChatTarget, options: { enabled: boolean }) => useChatCodeReview(target, options).notes

/** The review comments the next message passes on. */
export function useComposerCodeNotes(target: ChatTarget) {
  const { notes, add, remove, clear } = useComposerNotes(target, 'code-notes', useCodeNotes)
  return { codeNotes: notes, addCodeNotes: add, removeCodeNote: remove, clearCodeNotes: clear }
}
