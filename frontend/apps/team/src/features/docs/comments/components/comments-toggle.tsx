import { MessageSquare } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import type { ArtifactCommentsState } from '../hooks/use-artifact-comments'

/** Opens and closes the Comments panel, named, with how many comments are still open beside it. */
export function CommentsToggle({ comments }: { comments: ArtifactCommentsState }) {
  const { isOpen, toggle } = comments.panel
  return (
    <Button
      size="xs"
      variant="ghost"
      aria-pressed={isOpen}
      leftIcon={<MessageSquare size={14} aria-hidden />}
      color={isOpen ? 'ink' : 'ink.muted'}
      bg={isOpen ? 'surface.subtle' : undefined}
      _hover={{ color: 'ink', bg: 'surface.subtle' }}
      onClick={toggle}
    >
      {comments.openCount > 0 ? `Comments · ${comments.openCount}` : 'Comments'}
    </Button>
  )
}
