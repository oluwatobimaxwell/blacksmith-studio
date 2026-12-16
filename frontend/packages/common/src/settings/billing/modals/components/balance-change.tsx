import { ArrowRight } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

/** The wallet before and after: the thing actually being bought. */
export function BalanceChange({ before, after }: { before: number; after: number }) {
  return (
    // Tabular figures so both sides hold still as the amount changes.
    <Flex align="center" gap="md" sx={{ fontVariantNumeric: 'tabular-nums' }}>
      <Box flex="1" minW={0}>
        <Text variant="eyebrow" color="ink.muted">
          Balance now
        </Text>
        <Text fontFamily="mono" fontSize="16px" color="ink.subtle" mt="xs">
          {before.toLocaleString()}
        </Text>
      </Box>
      <Box color="ink.faint" flexShrink={0}>
        <ArrowRight size={16} aria-hidden />
      </Box>
      <Box flex="1" minW={0}>
        <Text variant="eyebrow" color="ink.muted">
          After this
        </Text>
        <Text fontFamily="mono" fontSize="16px" fontWeight={600} color="ink" mt="xs">
          {after.toLocaleString()}
        </Text>
      </Box>
    </Flex>
  )
}
