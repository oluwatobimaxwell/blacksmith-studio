import { forwardRef } from 'react'
import { CommentCard } from './comment-card'
import { CommentThreadBody } from './comment-thread-body'
import type { CommentThreadView } from '../types'

interface CommentThreadCardProps {
  thread: CommentThreadView
  isActive: boolean
  onSelect: () => void
  onResolve: (resolved: boolean) => void
  onReply: (body: string) => void
}

/** A thread in the margin, beside the words it is about, on its card. */
export const CommentThreadCard = forwardRef<HTMLDivElement, CommentThreadCardProps>(function CommentThreadCard(
  { thread, isActive, onSelect, onResolve, onReply },
  ref,
) {
  return (
    <CommentCard ref={ref} isActive={isActive} onClick={onSelect}>
      <CommentThreadBody thread={thread} isActive={isActive} hasQuote={false} onResolve={onResolve} onReply={onReply} />
    </CommentCard>
  )
})
