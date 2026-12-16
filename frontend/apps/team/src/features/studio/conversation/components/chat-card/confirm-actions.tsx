import type { ReactElement } from 'react'
import { ChatCardAction, Text } from '@blacksmith/ui-kit'

interface Props {
  confirmLabel: string
  confirmIcon: ReactElement
  isAnswering: boolean
  errorMessage: string | null
  onAnswer: (isConfirmed: boolean) => void
}

/** A card's footer while it waits on the developer: going ahead, or not, as two small pills. */
export function ConfirmActions({ confirmLabel, confirmIcon, isAnswering, errorMessage, onAnswer }: Props) {
  return (
    <>
      {errorMessage && (
        <Text fontSize="12px" color="danger" mr="auto">
          {errorMessage}
        </Text>
      )}
      <ChatCardAction isDisabled={isAnswering} onClick={() => onAnswer(false)}>
        Decline
      </ChatCardAction>
      <ChatCardAction variant="primary" leftIcon={confirmIcon} isLoading={isAnswering} onClick={() => onAnswer(true)}>
        {confirmLabel}
      </ChatCardAction>
    </>
  )
}
