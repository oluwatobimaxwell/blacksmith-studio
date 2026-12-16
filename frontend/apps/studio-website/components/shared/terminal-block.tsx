'use client'

import { HStack } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { CopyButton } from '@ui-kit/molecules/copy-button'

export interface TerminalBlockProps {
  command: string
  /** Off for a command that does not work yet, so nobody copies it. */
  isCopyable?: boolean
}

/** One shell command, in mono on a dark well. */
export function TerminalBlock({ command, isCopyable = true }: TerminalBlockProps) {
  return (
    <HStack
      justify="space-between"
      align="flex-start"
      spacing="md"
      px="md"
      py="sm"
      borderRadius="md"
      borderWidth="1px"
      borderColor="border"
      bg="surface.subtle"
    >
      <Text variant="mono" fontSize="13px" color="ink" overflowWrap="anywhere">
        <Text as="span" color="ink.faint" userSelect="none">
          ${' '}
        </Text>
        {command}
      </Text>
      {isCopyable && <CopyButton value={command} label="Copy command" />}
    </HStack>
  )
}
