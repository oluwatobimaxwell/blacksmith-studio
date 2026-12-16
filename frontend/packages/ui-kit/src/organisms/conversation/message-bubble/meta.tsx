import { HStack } from '@chakra-ui/react'
import { Text } from '../../../atoms/text'
import { useTextStyle } from '../../../hooks/use-theme-style'
import type { Participant } from '../types'
import { formatMessageTime } from './utils/format-message-time'

export function Meta({
  participant,
  createdAt,
  isOwn = false,
  isEdited = false,
}: {
  participant: Participant
  createdAt: string
  isOwn?: boolean
  isEdited?: boolean
}) {
  const metaStyle = useTextStyle('messageMeta')
  return (
    <HStack align="baseline" gap="10px" flexDirection={isOwn ? 'row-reverse' : 'row'} sx={metaStyle}>
      <Text as="span" fontSize="13px" fontWeight={600} color="ink" data-name>
        {participant.name}
      </Text>
      {participant.role && (
        <Text as="span" variant="eyebrow" fontSize="10px" color="ink.muted" letterSpacing="0.08em">
          {participant.role}
        </Text>
      )}
      <HStack align="baseline" gap="6px" ml="auto">
        {isEdited && (
          <Text as="span" fontSize="10px" fontStyle="italic" color="ink.faint">
            edited
          </Text>
        )}
        <Text
          as="span"
          title={new Date(createdAt).toLocaleString()}
          fontFamily="mono"
          fontSize="10px"
          color="ink.faint"
          letterSpacing="0.04em"
        >
          {formatMessageTime(createdAt)}
        </Text>
      </HStack>
    </HStack>
  )
}
