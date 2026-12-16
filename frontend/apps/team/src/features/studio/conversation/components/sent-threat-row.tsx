import { Box } from '@chakra-ui/react'
import pluralize from 'pluralize'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { ThreatRef } from '@/features/security/utils'

interface Props {
  threat: ThreatRef
  /** Opens it in the Security center's drawer. */
  onOpen: () => void
}

/** One threat a message handed over: how bad, what it is and where, and how many issues it clears; pressed, it opens
 *  in the Security center's drawer. */
export function SentThreatRow({ threat, onOpen }: Props) {
  const count = threat.findingIds.length
  return (
    <Flex
      as="button"
      type="button"
      onClick={onOpen}
      aria-label={`Open threat ${threat.title}`}
      w="full"
      textAlign="left"
      align="center"
      gap="sm"
      px="md"
      py="sm"
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
      transition="background 0.15s ease"
    >
      <Box aria-hidden flexShrink={0} alignSelf="stretch" w="3px" borderRadius="full" bg={threat.color} />
      <Flex direction="column" gap="2px" minW={0} flex={1}>
        <Flex align="baseline" gap="sm" minW={0}>
          <Text as="span" fontSize="12px" fontWeight={600} color={threat.color} flexShrink={0}>
            {threat.severity}
          </Text>
          <Text as="span" fontSize="13px" fontWeight={600} color="ink" noOfLines={1} minW={0}>
            {threat.title}
          </Text>
        </Flex>
        <Text as="span" fontSize="11px" fontFamily="mono" color="ink.faint" noOfLines={1} title={threat.where}>
          {threat.where}
        </Text>
      </Flex>
      {count > 1 && (
        <Text as="span" fontSize="11px" color="ink.muted" flexShrink={0}>
          {pluralize('issue', count, true)}
        </Text>
      )}
    </Flex>
  )
}
