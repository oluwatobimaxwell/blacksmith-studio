import { Check } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

/** The three things a buyer worries about when the number is bigger
 *  than they expected. All true, all load-bearing. */
const ASSURANCES = [
  'Credits never expire',
  'Unused credits roll over every month',
  'Only spent after your monthly bundle runs out',
]

interface AssuranceListProps {
  /** What is promised. The credit assurances when left out. */
  items?: string[]
  /** The ticks' colour, for a list that is the point of its card
   *  rather than the small print under it. */
  tone?: string
}

export function AssuranceList({ items = ASSURANCES, tone = 'ink.muted' }: AssuranceListProps) {
  return (
    <Flex direction="column" gap="sm">
      {items.map((line) => (
        <Flex key={line} align="flex-start" gap="sm">
          <Box color={tone} flexShrink={0} mt="2px">
            <Check size={14} strokeWidth={2.5} aria-hidden />
          </Box>
          <Text fontSize="13px" color="ink.subtle">
            {line}
          </Text>
        </Flex>
      ))}
    </Flex>
  )
}
