import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

/** One of the sprint's pace bars: its name, how full it is, and the share as a figure. */
export function PaceBar({ label, share, color }: { label: string; share: number; color: string }) {
  return (
    <Flex align="center" gap="sm">
      <Text as="span" fontSize="12px" color="ink.faint" w="34px" flexShrink={0}>
        {label}
      </Text>
      <Box flex={1} h="6px" borderRadius="full" bg="surface.subtle" overflow="hidden">
        <Box
          h="full"
          w={`${Math.round(share * 100)}%`}
          minW={share > 0 ? '6px' : 0}
          borderRadius="full"
          bg={color}
          transition="width 0.6s cubic-bezier(0.2, 0, 0, 1)"
        />
      </Box>
      <Text
        as="span"
        fontSize="12px"
        color="ink.muted"
        minW="40px"
        textAlign="right"
        whiteSpace="nowrap"
        flexShrink={0}
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {Math.round(share * 100)}%
      </Text>
    </Flex>
  )
}
