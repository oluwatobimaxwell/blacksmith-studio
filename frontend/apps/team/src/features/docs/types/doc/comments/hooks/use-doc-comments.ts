import { useMemo, type RefObject } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { useBlockComment, useBlockThreads, type useBlockEditor } from '@blacksmith/ui-kit'
import { commentMargin, useArtifactComments, useCommentDraft, useMarginRoom } from '../../../../comments'
import { docAnchors } from '../utils/doc-anchors'
import { docCommentType } from '../utils/doc-comment-type'

/** Comments on a doc: its threads level with the text they are about, painted in it; a new comment on selected
 *  text, for the agent, which opens a thread; and the agent's suggestions, struck through in the text until accepted
 *  into it or rejected. Clicking a thread's text picks its thread. Comments start only where the agent can be asked. */
export function useDocComments(
  doc: ProjectDocument,
  editor: ReturnType<typeof useBlockEditor>,
  scrollRef: RefObject<HTMLElement | null>,
  onAsk: ((request: string) => void) | undefined,
) {
  const type = useMemo(() => docCommentType(editor, scrollRef), [editor, scrollRef])
  const comments = useArtifactComments(doc, type)
  const anchors = useMemo(() => docAnchors(comments.raw), [comments.raw])
  const room = useMarginRoom(comments)
  const tops = useBlockThreads(editor, scrollRef, anchors, comments.activeId, room.pick)
  const selected = useBlockComment(editor, scrollRef)
  const target = selected.target && {
    anchor: { block_id: selected.target.blockId },
    quote: selected.target.quote,
    top: selected.target.top,
  }
  const draft = useCommentDraft(doc, target, selected.close, onAsk ?? (() => undefined), comments.select)
  const margin = commentMargin(comments, tops, draft, room.hasRoom)
  return { comments, margin, viewRef: room.viewRef, start: onAsk ? selected.start : undefined }
}

export type DocCommentsState = ReturnType<typeof useDocComments>
