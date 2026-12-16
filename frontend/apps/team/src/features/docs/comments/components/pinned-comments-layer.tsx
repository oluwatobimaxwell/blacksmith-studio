import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { CommentThreadCard } from '@blacksmith/ui-kit'
import type { ArtifactCommentsState } from '../hooks/use-artifact-comments'
import type { CommentDraftState } from '../hooks/use-comment-draft'
import { usePinnedComments, type PinSpot } from '../hooks/use-pinned-comments'
import { CommentDraftCard } from './comment-draft-card'
import { CommentPin } from './comment-pin'
import { FloatingCommentCard } from './floating-comment-card'

interface PinnedCommentsLayerProps {
  comments: ArtifactCommentsState
  spots: readonly PinSpot[]
  draft: CommentDraftState
  /** Where a new comment was placed, while its card is open. */
  placed: { left: number; top: number } | null
  draftPlaceholder?: string
  /** What else sits over the artifact, under the pins: such as what takes the click that places a comment. */
  children?: ReactNode
}

/** An artifact's comments over its view: pins on the open threads, the chosen one's card beside it, and a new
 *  comment's card where it was placed. */
export function PinnedCommentsLayer({
  comments,
  spots,
  draft,
  placed,
  draftPlaceholder = 'Ask for a change here',
  children,
}: PinnedCommentsLayerProps) {
  const layer = usePinnedComments(comments, spots, placed)
  const { active } = layer
  return (
    <Box ref={layer.viewRef} position="absolute" inset={0} pointerEvents="none" overflow="hidden" zIndex={3}>
      {children}
      {layer.pins.map((pin) => (
        <CommentPin
          key={pin.id}
          left={pin.left}
          top={pin.top}
          author={pin.thread.comments[0]?.author}
          count={pin.thread.comments.length}
          isActive={pin.id === comments.activeId}
          label={`Comment on ${pin.thread.quote}`}
          onClick={() => comments.select(pin.id)}
        />
      ))}
      {active && (
        <FloatingCommentCard ref={layer.cardRef} {...active.place}>
          <CommentThreadCard
            thread={active.pin.thread}
            isActive
            onSelect={() => undefined}
            onResolve={(resolved) => comments.resolve(active.pin.id, resolved)}
            onReply={(body) => comments.reply(active.pin.id, body)}
          />
        </FloatingCommentCard>
      )}
      {layer.draft && (
        <>
          <CommentPin left={layer.draft.spot.left} top={layer.draft.spot.top} isActive label="New comment" />
          <FloatingCommentCard {...layer.draft.place}>
            <CommentDraftCard draft={draft} placeholder={draftPlaceholder} />
          </FloatingCommentCard>
        </>
      )}
    </Box>
  )
}
