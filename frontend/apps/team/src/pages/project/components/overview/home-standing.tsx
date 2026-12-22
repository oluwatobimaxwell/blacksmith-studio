import { Flex, LiveDot, Text } from '@blacksmith/ui-kit'
import type { HeadlinePart } from '@/shared/components/headline-parts'
import { headlineWorst, type ProjectHealth } from '../../utils'

/** Under the project's name: how it stands in a word, in its colour, then the one thing that matters most; the rest is
 *  in the lists below. */
export function HomeStanding({ health, headline }: { health: ProjectHealth; headline: HeadlinePart[] }) {
  const worst = headlineWorst(headline)
  return (
    <Flex as="span" align="center" gap="sm" minW={0} fontSize="14px">
      <LiveDot intent={health.tone} size="sm" />
      <Text as="span" fontSize="inherit" fontWeight={500} color={health.tone} flexShrink={0}>
        {health.label}
      </Text>
      {worst && (
        <Text as="span" fontSize="inherit" color="ink.muted" noOfLines={1} minW={0}>
          {worst}
        </Text>
      )}
    </Flex>
  )
}
