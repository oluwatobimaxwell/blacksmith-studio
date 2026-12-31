import { ChatStepAction } from '@blacksmith/ui-kit'

/** The way from a testing step to its case, whole, in a drawer over the chat. */
export function OpenCaseAction({ onOpen }: { onOpen: () => void }) {
  return <ChatStepAction onClick={onOpen}>Open case</ChatStepAction>
}
