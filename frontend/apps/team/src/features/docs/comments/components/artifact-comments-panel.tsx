import { CommentsPanel } from '@blacksmith/ui-kit'
import type { ArtifactCommentsState } from '../hooks/use-artifact-comments'

/** Every comment on the artifact, open or resolved, beside it. */
export function ArtifactCommentsPanel({ comments }: { comments: ArtifactCommentsState }) {
  if (!comments.panel.isOpen) return null
  return (
    <CommentsPanel
      threads={comments.views}
      filter={comments.panel.filter}
      onFilter={comments.panel.setFilter}
      activeId={comments.activeId}
      onSelect={comments.choose}
      onResolve={comments.resolve}
      onReply={comments.reply}
      onClose={comments.panel.close}
      howToComment={comments.howToComment}
    />
  )
}
