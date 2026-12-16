import { MessageSquareText, Plus } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import { PanelEmpty } from '../../panel-empty'

interface CommentEmptyProps {
  onAddComment?: () => void
}

/** The comments tab with nothing in it. Its own component rather than
 *  a `PanelEmpty` at the call site, because it is the one panel here
 *  with something the reader can do about it. */
export function CommentEmpty({ onAddComment }: CommentEmptyProps) {
  return (
    <PanelEmpty
      icon={<MessageSquareText size={20} aria-hidden />}
      title="No comments yet"
      description="Start the discussion. Add context, ask questions, or coordinate next steps."
      action={
        onAddComment && (
          <Button variant="secondary" size="sm" leftIcon={<Plus size={14} aria-hidden />} onClick={onAddComment}>
            Add comment
          </Button>
        )
      }
    />
  )
}
