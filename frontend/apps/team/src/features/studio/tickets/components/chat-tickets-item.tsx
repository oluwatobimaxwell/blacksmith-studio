import { ListChecks } from 'lucide-react'
import { Text } from '@blacksmith/ui-kit'
import { InnerSidebarItem } from '@/shared/components/studio-frame'

interface Props {
  /** How many tickets this chat works, and whether they are what shows. */
  inChat: number
  isChat: boolean
  /** Shows the tickets this chat works; none for a chat that works none, which has no such row. */
  onShowChat: (() => void) | null
}

/** The work sidebar's row for the tickets this chat works, with how many; nothing for a chat that works none. */
export function ChatTicketsItem({ inChat, isChat, onShowChat }: Props) {
  if (!onShowChat) return null
  return (
    <InnerSidebarItem
      to={onShowChat}
      label="This chat"
      icon={<ListChecks size={14} aria-hidden />}
      end={
        <Text as="span" fontSize="11px" color="ink.faint">
          {inChat}
        </Text>
      }
      isActive={isChat}
    />
  )
}
