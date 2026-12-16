import { HStack } from '@chakra-ui/react'
import { Text } from '../../../atoms/text'

interface StatusLineProps {
  disabled: boolean
  disabledReason?: string
  errorNote: string | null
  showHint: boolean
  showCounter: boolean
  draftLength: number
  maxLength?: number
}

/**
 * Bottom-of-composer status row. Hosts the keyboard hint, rejection
 * error, disabled-reason copy, and the character counter — at most one
 * of those occupies the left slot at a time.
 */
export function StatusLine({
  disabled,
  disabledReason,
  errorNote,
  showHint,
  showCounter,
  draftLength,
  maxLength,
}: StatusLineProps) {
  return (
    <HStack justify="space-between" px="4px" gap="md">
      <Text as="span" fontSize="11.5px" color={errorNote ? 'danger' : 'ink.faint'} flex={1}>
        {errorNote ??
          (disabled && disabledReason ? disabledReason : showHint ? 'Enter to send · Shift+Enter for newline' : '')}
      </Text>
      {showCounter && maxLength !== undefined && (
        <Text
          as="span"
          fontSize="11.5px"
          fontFamily="mono"
          color={draftLength >= maxLength ? 'danger' : 'ink.faint'}
          flexShrink={0}
        >
          {draftLength} / {maxLength}
        </Text>
      )}
    </HStack>
  )
}
