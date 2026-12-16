import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { ActionMenu, type ActionMenuItem } from '../../../atoms/menu'
import { IconButton } from '../../../atoms/icon-button'

export interface MessageActionsProps {
  /** Enter inline-edit mode. Omit to hide the Edit item. */
  onEdit?: () => void
  /** Unsend the message. Omit to hide the Unsend item. */
  onDelete?: () => void
}

/**
 * Hover-revealed kebab menu for a message the current user owns —
 * Edit and Unsend. Rendered only by `MessageBubble` when at least one
 * handler is provided, so agent turns and other people's messages never
 * show it. The trigger deliberately passes a bare `IconButton` (no
 * `as`/`type`) so `ActionMenu` can adopt it as the menu button without
 * breaking click wiring.
 */
export function MessageActions({ onEdit, onDelete }: MessageActionsProps) {
  const items: ActionMenuItem[] = []
  if (onEdit) {
    items.push({ label: 'Edit', icon: <Pencil size={14} />, onClick: onEdit })
  }
  if (onDelete) {
    items.push({
      label: 'Unsend',
      icon: <Trash2 size={14} />,
      onClick: onDelete,
      isDanger: true,
    })
  }
  if (items.length === 0) return null

  return (
    <ActionMenu
      placement="bottom-end"
      trigger={
        <IconButton aria-label="Message actions" icon={<MoreHorizontal size={16} />} variant="ghost" size="xs" />
      }
      items={items}
    />
  )
}
