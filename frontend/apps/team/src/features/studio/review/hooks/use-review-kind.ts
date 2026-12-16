import { chatOwnerId, type ChatTarget } from '@/api/hooks/chat'
import { useStudioField } from '@/stores'
import type { ReviewKind } from '../utils/review-kinds'

/** Which reviews the Reviews tab shows, the code's comments or the design notes, kept with the chat's view. */
export function useReviewKind(target: ChatTarget) {
  const [kind, setKind] = useStudioField(chatOwnerId(target), 'reviews')
  return { kind: (kind === 'design' ? 'design' : 'code') as ReviewKind, setKind }
}
