import { CommentThreadCard, type CommentMarginItem } from '@blacksmith/ui-kit'
import { CommentDraftCard } from '../components/comment-draft-card'
import type { ArtifactCommentsState } from '../hooks/use-artifact-comments'
import type { CommentDraftState } from '../hooks/use-comment-draft'

const MARGIN_MIN_VIEW_WIDTH = 1100

/** Whether a view this wide has room for cards beside the text; narrower, threads show only in the Comments panel. */
export function hasMarginRoom(viewWidth: number) {
  return viewWidth >= MARGIN_MIN_VIEW_WIDTH
}

/** The cards beside the artifact, and the one that sits level with its text: a new comment being written, always;
 *  and the open threads that have a place in the view, with their pending suggestions in them, unless the Comments
 *  panel shows them or the view has no room beside the text. */
export function commentMargin(
  comments: ArtifactCommentsState,
  tops: Map<string, number>,
  draft: CommentDraftState,
  hasRoom: boolean,
): { items: CommentMarginItem[]; activeKey: string | null } {
  const items = comments.panel.isOpen || !hasRoom ? [] : threadItems(comments, tops)
  if (!draft.target) return { items, activeKey: comments.activeId }
  return {
    items: [...items, { key: 'draft', top: draft.target.top, node: <CommentDraftCard draft={draft} /> }],
    activeKey: 'draft',
  }
}

function threadItems(comments: ArtifactCommentsState, tops: Map<string, number>): CommentMarginItem[] {
  return comments.views.flatMap((thread) => {
    const top = tops.get(thread.id)
    if (top === undefined || thread.isResolved) return []
    return [
      {
        key: thread.id,
        top,
        node: (
          <CommentThreadCard
            thread={thread}
            isActive={thread.id === comments.activeId}
            onSelect={() => comments.select(thread.id)}
            onResolve={(resolved) => comments.resolve(thread.id, resolved)}
            onReply={(body) => comments.reply(thread.id, body)}
          />
        ),
      },
    ]
  })
}
