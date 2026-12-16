import { Check } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

/** What a plan gives back, one short line each with a tick. */
export function PlanNeededPoints({ points }: { points: string[] }) {
  if (points.length === 0) return null
  return (
    <Flex as="ul" direction="column" gap="sm" listStyleType="none" m={0} p="md" borderRadius="lg" bg="surface.subtle">
      {points.map((point) => (
        <Flex as="li" key={point} align="center" gap="sm">
          <Box color="success" flexShrink={0} display="grid" placeItems="center">
            <Check size={16} strokeWidth={2.2} aria-hidden />
          </Box>
          <Text variant="body">{point}</Text>
        </Flex>
      ))}
    </Flex>
  )
}
