import { Box } from '@chakra-ui/react'
import { MessageSquare } from 'lucide-react'
import { IconButton, NotificationBadge, Tooltip } from '@blacksmith/ui-kit'
import type { ArtifactCommentsState } from '../hooks/use-artifact-comments'

/** Opens and closes the Comments panel; a dot says some comments are still open. */
export function CommentsToggle({ comments }: { comments: ArtifactCommentsState }) {
  return (
    <Tooltip label={comments.panel.isOpen ? 'Hide comments' : 'Comments'}>
      <Box position="relative">
        <IconButton
          aria-label="Comments"
          aria-pressed={comments.panel.isOpen}
          icon={<MessageSquare size={15} aria-hidden />}
          size="xs"
          variant="ghost"
          color={comments.panel.isOpen ? 'ink' : 'ink.faint'}
          _hover={{ color: 'ink' }}
          onClick={comments.panel.toggle}
        />
        {comments.openCount > 0 && (
          <NotificationBadge
            label="Open comments"
            size="sm"
            withHalo
            position="absolute"
            top="3px"
            right="3px"
            pointerEvents="none"
          />
        )}
      </Box>
    </Tooltip>
  )
}
