import { MessageSquare } from 'lucide-react'
import { useComponentsContext } from '@blocknote/react'

/** At the end of the bar over selected text: comments on it. */
export function CommentButton({ onComment }: { onComment: () => void }) {
  const Components = useComponentsContext()!
  return (
    <Components.FormattingToolbar.Button
      className="bn-button"
      label="Comment"
      mainTooltip="Comment"
      icon={<MessageSquare size={16} aria-hidden />}
      onClick={onComment}
    />
  )
}
