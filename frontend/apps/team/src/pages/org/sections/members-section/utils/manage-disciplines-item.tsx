import { Tag } from 'lucide-react'
import type { ActionMenuItem } from '@blacksmith/ui-kit'

/** The Members menu's way into the disciplines people pick. */
export function manageDisciplinesItem(onOpen: () => void): ActionMenuItem {
  return { icon: <Tag size={14} aria-hidden />, label: 'Manage disciplines', onClick: onOpen }
}
