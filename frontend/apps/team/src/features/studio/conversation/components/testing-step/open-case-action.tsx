import { ArrowRight } from 'lucide-react'
import { ChatCardAction } from '@blacksmith/ui-kit'

/** The way from a testing card to its case, whole, in a drawer over the chat. */
export function OpenCaseAction({ onOpen }: { onOpen: () => void }) {
  return (
    <ChatCardAction onClick={onOpen} rightIcon={<ArrowRight size={12} aria-hidden />}>
      Open test case
    </ChatCardAction>
  )
}
