import { Columns3 } from 'lucide-react'
import {
  InnerSidebarItem,
  InnerSidebarPanel,
  InnerSidebarSection,
  InnerSidebarToggle,
  SUB_BAR_HEIGHT,
} from '@/shared/components/studio-frame'
import { ChatTicketsItem } from './chat-tickets-item'

interface Props {
  board: { to: string | (() => void); isActive: boolean }
  /** How many tickets this chat works, and whether they are what shows. */
  inChat: number
  isChat: boolean
  /** Shows the tickets this chat works; none for a chat that works none, which has no such row. */
  onShowChat: (() => void) | null
  /** Folds the panel away, leaving the board open. */
  onFold: () => void
}

/** Beside the work in a Flow project's Tickets tab: the tickets this chat works, and the board, which holds the rest. */
export function FlowTicketsPanel({ board, inChat, isChat, onShowChat, onFold }: Props) {
  return (
    <InnerSidebarPanel
      headHeight={SUB_BAR_HEIGHT}
      title="Work"
      action={<InnerSidebarToggle isCollapsed={false} onToggle={onFold} side="right" label="Hide the work" />}
    >
      <InnerSidebarSection>
        <ChatTicketsItem inChat={inChat} isChat={isChat} onShowChat={onShowChat} />
        <InnerSidebarItem
          to={board.to}
          label="Board"
          icon={<Columns3 size={14} aria-hidden />}
          isActive={board.isActive}
        />
      </InnerSidebarSection>
    </InnerSidebarPanel>
  )
}
