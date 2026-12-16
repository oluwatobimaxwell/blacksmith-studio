import { Box, HStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import {
  TIMELINE_BARS as BARS,
  TIMELINE_MONTHS as MONTHS,
  TIMELINE_MONTH_PX as MONTH_PX,
} from '../../utils/tip-examples'
import { TipBlock } from './tip-block'

/** A project's timeline: its months, and its phases laid along them in turn. */
export function TimelineExample() {
  return (
    <Box position="relative" w={`${MONTHS.length * MONTH_PX}px`} h="104px">
      <HStack spacing={0} borderBottomWidth="1px" borderColor="border.subtle">
        {MONTHS.map((month) => (
          <Text
            key={month}
            w={`${MONTH_PX}px`}
            fontSize="10px"
            color="ink.muted"
            pl="2px"
            borderLeftWidth="1px"
            borderColor="border.subtle"
          >
            {month}
          </Text>
        ))}
      </HStack>
      {BARS.map((bar, index) => (
        <TipBlock
          key={bar.label}
          at={200 + index * 250}
          position="absolute"
          top={`${22 + index * 20}px`}
          left={`${bar.from * MONTH_PX}px`}
          w={`${bar.span * MONTH_PX}px`}
          h="16px"
          px="xs"
          borderRadius="sm"
          bg={bar.bg}
          transformOrigin="left"
        >
          <Text fontSize="10px" color="gray.800" lineHeight="16px" noOfLines={1}>
            {bar.label}
          </Text>
        </TipBlock>
      ))}
    </Box>
  )
}
