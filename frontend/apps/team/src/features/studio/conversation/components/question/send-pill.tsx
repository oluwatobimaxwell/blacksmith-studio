import { HStack } from '@chakra-ui/react'
import { ChatCardAction } from '@blacksmith/ui-kit'
import { Kbd } from '@blacksmith/common/kbd'
import { isMac } from '@blacksmith/common/shortcuts'

interface Props {
  label: string
  isDisabled?: boolean
  /** On its way: a spinner in place of the keys, and no second press. */
  isSending?: boolean
  onSend: () => void
}

/** Sends a question card's answer: a small pill with the keys that send it too, and a spinner while it goes. */
export function SendPill({ label, isDisabled = false, isSending = false, onSend }: Props) {
  return (
    <ChatCardAction
      variant="primary"
      pl="sm"
      pr="4px"
      aria-label={label}
      isDisabled={isDisabled}
      isLoading={isSending}
      loadingText={label}
      spinnerPlacement="end"
      onClick={onSend}
      rightIcon={
        <HStack spacing="2px" aria-hidden>
          <Kbd>{isMac() ? '⌘' : 'Ctrl'}</Kbd>
          <Kbd>↵</Kbd>
        </HStack>
      }
    >
      {label}
    </ChatCardAction>
  )
}
