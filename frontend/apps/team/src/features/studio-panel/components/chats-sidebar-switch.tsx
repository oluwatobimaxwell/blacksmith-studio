import { PanelLeft } from 'lucide-react'
import { BarIconButton } from '@/shared/components/studio-frame'

interface Props {
  isOpen: boolean
  onToggle: () => void
}

/** At the left end of the studio's bar: shows or hides the chats down its left. */
export function ChatsSidebarSwitch({ isOpen, onToggle }: Props) {
  return (
    <BarIconButton
      label={isOpen ? 'Hide the chats' : 'Show the chats'}
      icon={<PanelLeft size={17} />}
      isActive={isOpen}
      onClick={onToggle}
    />
  )
}
