import { Box } from '@chakra-ui/react'
import { Flex, LiveDot, Text } from '@blacksmith/ui-kit'
import type { InnerSidebarHint } from '../utils/inner-sidebar-hint'

/** Colour a hint's word takes: trouble in its own colour, anything else quiet. */
const WORD_COLOR: Partial<Record<string, string>> = { danger: 'danger', warning: 'warning', success: 'success' }

/** At the end of a sidebar row: what is going on there, a dot and, when it says one, a word or a figure. */
export function InnerSidebarHintMark({ hint }: { hint: InnerSidebarHint }) {
  return (
    <Flex align="center" gap="4px">
      {hint.dot ? (
        <LiveDot intent={hint.dot} size="sm" pulse={hint.pulse ?? false} />
      ) : (
        <Box w="7px" h="7px" borderRadius="full" bg="ink.faint" aria-hidden />
      )}
      {hint.label && (
        <Text
          as="span"
          fontSize="11px"
          fontWeight={500}
          color={(hint.dot && WORD_COLOR[hint.dot]) || 'ink.faint'}
          sx={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {hint.label}
        </Text>
      )}
    </Flex>
  )
}
