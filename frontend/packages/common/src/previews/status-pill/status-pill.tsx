import { HStack } from '@chakra-ui/react'
import { LiveDot, Text } from '@blacksmith/ui-kit'
import type { PreviewStatus } from '../utils'

/** A status, the same chip wherever it shows: a preview's, and the
 *  codebase's beside it on the sidebar card. */
export function StatusPill({ status }: { status: Pick<PreviewStatus, 'label' | 'dot'> }) {
  return (
    <HStack
      spacing="6px"
      px="sm"
      py="2px"
      borderRadius="full"
      border="1px solid"
      borderColor="border.subtle"
      bg="surface.subtle"
      flexShrink={0}
      w="fit-content"
    >
      {status.dot && <LiveDot intent={status.dot} size="sm" />}
      <Text fontSize="11.5px" fontWeight={500} color="ink.muted" lineHeight="short" whiteSpace="nowrap">
        {status.label}
      </Text>
    </HStack>
  )
}
