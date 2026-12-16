import { useMemo, useRef } from 'react'
import { useOutsideClick } from '@chakra-ui/react'
import type { ArtifactCommentsState } from './use-artifact-comments'
import type { CommentDraftTarget } from './use-comment-draft'
import { cardPlace } from '../utils/card-place'

/** Where an open thread's pin sits in the artifact's view, by its thread's id. */
export interface PinSpot {
  id: string
  left: number
  top: number
}

/** A new comment placed over an artifact: what it is about, and where in the view its card opens. */
export interface PlacedComment extends CommentDraftTarget {
  left: number
}

/** Comments pinned over an artifact: the pins of the threads the artifact could place, each with its thread; the
 *  chosen thread's card beside its pin, put away by a click elsewhere; and a new comment's card beside where it was
 *  placed. */
export function usePinnedComments(
  comments: ArtifactCommentsState,
  spots: readonly PinSpot[],
  placed: { left: number; top: number } | null,
) {
  const viewRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const views = useMemo(() => new Map(comments.views.map((view) => [view.id, view])), [comments.views])
  const pins = spots.flatMap((spot) => {
    const thread = views.get(spot.id)
    return thread ? [{ ...spot, thread }] : []
  })
  const active = pins.find((pin) => pin.id === comments.activeId) ?? null
  const width = active || placed ? (viewRef.current?.clientWidth ?? 0) : 0

  useOutsideClick({ ref: cardRef, handler: () => comments.select(null), enabled: active !== null })

  return {
    viewRef,
    cardRef,
    pins,
    active: active && { pin: active, place: cardPlace(active, width) },
    draft: placed && { spot: placed, place: cardPlace(placed, width) },
  }
}
