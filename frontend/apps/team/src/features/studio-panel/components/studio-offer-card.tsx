import { ArrowUpRight, SquareTerminal } from 'lucide-react'
import { ChatCard, ChatCardAction } from '@blacksmith/ui-kit'

interface Props {
  /** What the studio is asked to do, waiting in its box once there. */
  brief: string
  onGo: () => void
  isGoing: boolean
}

/** The agent's offer to take the work to the studio, in the chat: what it would ask there, and the way to go, which
 *  opens a new studio chat with this brief waiting to be sent. */
export function StudioOfferCard({ brief, onGo, isGoing }: Props) {
  return (
    <ChatCard
      icon={SquareTerminal}
      title="This needs the studio"
      description={brief}
      footer={
        <ChatCardAction
          variant="primary"
          rightIcon={<ArrowUpRight size={12} aria-hidden />}
          isLoading={isGoing}
          onClick={onGo}
        >
          Go to studio
        </ChatCardAction>
      }
    />
  )
}
