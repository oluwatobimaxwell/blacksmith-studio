import type { ReactNode } from 'react'
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { ActionMenu, type ActionMenuItem, Flex, IconButton, Text, Tooltip } from '@blacksmith/ui-kit'
import type { Comment } from '@blacksmith/api'
import { formatTaskDateTime, formatTaskRelative } from '../../utils/task-format'

interface CommentHeaderProps {
  comment: Comment
  authorName: string
  /** Sits after the timestamp, before the author's menu claims the
   *  rest of the line. */
  accessory?: ReactNode
  /** The menu is the author's alone, and only while they are reading
   *  rather than editing — the edit form carries its own controls. */
  onEdit?: () => void
  onDelete?: () => void
}

/**
 * Who wrote it and when, with what they can do about it.
 *
 * The timestamp is relative in the line and exact in the tooltip: "2h
 * ago" is what a reader wants while scanning, and the date is what
 * they want when something turns out to matter.
 */
export function CommentHeader({ comment, authorName, accessory, onEdit, onDelete }: CommentHeaderProps) {
  const timeLabel = comment.edited_at
    ? `Edited ${formatTaskDateTime(comment.edited_at)}`
    : formatTaskDateTime(comment.created_at)

  const items: ActionMenuItem[] = [
    {
      icon: <Pencil size={13} aria-hidden />,
      label: 'Edit',
      onClick: onEdit ?? (() => {}),
    },
    { divider: true },
    {
      icon: <Trash2 size={13} aria-hidden />,
      label: 'Delete',
      onClick: onDelete ?? (() => {}),
      isDanger: true,
    },
  ]

  return (
    <Flex align="center" gap="sm" wrap="wrap">
      <Text as="span" fontSize="14px" color="ink" fontWeight={600}>
        {authorName}
      </Text>
      <Tooltip label={timeLabel} openDelay={300}>
        <Text as="span" fontSize="12.5px" color="ink.faint">
          {formatTaskRelative(comment.created_at)}
          {comment.edited_at && ' · edited'}
        </Text>
      </Tooltip>
      {accessory}
      {onEdit && onDelete && (
        <Box ml="auto">
          <ActionMenu
            placement="bottom-end"
            trigger={
              <IconButton
                aria-label="Comment actions"
                size="xs"
                variant="ghost"
                icon={<MoreHorizontal size={14} aria-hidden />}
                color="ink.faint"
                _hover={{ color: 'ink.muted' }}
              />
            }
            items={items}
            listProps={{ minW: '160px' }}
          />
        </Box>
      )}
    </Flex>
  )
}
