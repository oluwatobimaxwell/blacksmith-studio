import { Menu } from 'lucide-react'
import { IconButton } from '@blacksmith/ui-kit'
import { iconButtonLook } from '@blacksmith/common'

/** On a phone, at the head of the bar: brings the open page's inner sidebar out. */
export function InnerSidebarOpenButton({ onOpen }: { onOpen: () => void }) {
  return (
    <IconButton
      aria-label="Open the sidebar"
      {...iconButtonLook('bar', false)}
      flexShrink={0}
      icon={<Menu size={18} aria-hidden />}
      onClick={onOpen}
    />
  )
}
