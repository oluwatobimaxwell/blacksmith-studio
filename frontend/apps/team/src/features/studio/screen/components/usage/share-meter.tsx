import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

/** A share as a short rounded meter with its percent beside it, sized to sit in a slim row. */
export function ShareMeter({ percent }: { percent: number }) {
  return (
    <Flex align="center" gap="6px" flexShrink={0} aria-label={`${Math.round(percent)}% of the session`}>
      <Box w="44px" h="5px" borderRadius="full" bg="surface.subtle" overflow="hidden" aria-hidden>
        <Box h="full" w={`${percent}%`} minW={percent > 0 ? '3px' : 0} borderRadius="full" bg="accent" />
      </Box>
      <Text
        fontSize="11px"
        fontFamily="mono"
        color="ink.faint"
        w="30px"
        textAlign="right"
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {Math.round(percent)}%
      </Text>
    </Flex>
  )
}
