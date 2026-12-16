import { Box, Flex } from '@chakra-ui/react'
import { LiveDot } from '../../atoms/live-dot'
import { Text } from '../../atoms/text'
import type { BadgeIntent } from '../../atoms/badge'
import { STATUS_COLOR } from './utils/status-color'

export interface ChatCardStatusProps {
  label: string
  intent?: BadgeIntent
  /** Still under way: the dot pulses. */
  isWorking?: boolean
}

/** How a chat card stands, at its header's end: a dot and a few words, in sentence case. */
export function ChatCardStatus({ label, intent = 'neutral', isWorking = false }: ChatCardStatusProps) {
  return (
    <Flex align="center" gap="6px" color={STATUS_COLOR[intent]}>
      {isWorking ? (
        <LiveDot intent="working" size="sm" />
      ) : (
        <Box w="6px" h="6px" borderRadius="full" bg="currentColor" flexShrink={0} aria-hidden />
      )}
      <Text as="span" fontSize="12px" fontWeight={500} color="inherit" whiteSpace="nowrap">
        {label}
      </Text>
    </Flex>
  )
}
