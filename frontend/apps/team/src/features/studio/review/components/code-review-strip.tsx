import { MessageSquareCode } from 'lucide-react'
import type { ChatTarget } from '@/api/hooks/chat'
import { useCodeReviewStrip } from '../hooks/use-code-review-strip'
import { ReviewNotesStrip } from './review-notes-strip'

/** On the pull request: the comments on its code, as one line opening them; none until there is one. */
export function CodeReviewStrip({ target }: { target: ChatTarget }) {
  const strip = useCodeReviewStrip(target)
  if (!strip.tally.total) return null
  return (
    <ReviewNotesStrip
      icon={<MessageSquareCode size={13} aria-hidden />}
      title="Code comments"
      tally={strip.tally}
      onOpen={strip.open}
    />
  )
}
