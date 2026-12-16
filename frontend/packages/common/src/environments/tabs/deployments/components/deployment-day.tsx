import { VStack } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { DeploymentDay as Day } from '../utils/deployment-days'
import { HistoryRow } from './history-row'

interface Props {
  day: Day
  hrefOf: (deploymentId: string) => string
  liveIds: readonly string[]
}

/** One day of deploys: its name and how it went, then its deploys on a timeline. */
export function DeploymentDay({ day, hrefOf, liveIds }: Props) {
  return (
    <VStack align="stretch" spacing={0}>
      <Flex align="baseline" justify="space-between" gap="md" px="lg" pt="md" pb="xs">
        <Text variant="eyebrow" color="ink.faint">
          {day.label}
        </Text>
        <Text as="span" fontSize="11.5px" color="ink.faint">
          {day.summary}
        </Text>
      </Flex>
      {day.deployments.map((deployment) => (
        <HistoryRow
          key={deployment.id}
          deployment={deployment}
          href={hrefOf(deployment.id)}
          isLive={liveIds.includes(deployment.id)}
        />
      ))}
    </VStack>
  )
}
