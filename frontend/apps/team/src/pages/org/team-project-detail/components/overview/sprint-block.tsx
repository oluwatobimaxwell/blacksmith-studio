import { Box, Flex, SimpleGrid } from '@chakra-ui/react'
import { Badge, RecordFrame, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common'
import type { ProjectSprints } from '@blacksmith/api'
import { Figure } from './figure'
import { byPage } from '@/shared/utils'

/**
 * The sprints: the one that is running, and how many there have been.
 *
 * The running sprint gets the room — it is the only one whose outcome
 * anybody can still change — with its board as a share of itself, so
 * "9 of 14" reads before the bar does.
 */
export function SprintBlock({ sprints }: { sprints: ProjectSprints }) {
  const current = sprints.current

  return (
    <RecordFrame>
      {current ? (
        <Box px="lg" py="lg">
          <Flex align="baseline" justify="space-between" gap="md" wrap="wrap">
            <Flex align="baseline" gap="sm" minW={0}>
              <Text variant="eyebrow" color="ink.muted">
                Sprint {current.number}
              </Text>
              <Badge intent="success">Running</Badge>
            </Flex>
            <Text fontSize="11.5px" color="ink.faint">
              Ends {formatRelativeTime(current.end_date) || current.end_date}
            </Text>
          </Flex>

          <Text fontSize="15px" fontWeight={600} color="ink" mt="sm" noOfLines={1}>
            {current.name}
          </Text>
          {current.goal && (
            <Text fontSize="12.5px" color="ink.muted" mt="2px" noOfLines={2}>
              {current.goal}
            </Text>
          )}

          <Flex align="center" gap="md" mt="lg">
            <Box flex="1" h="8px" borderRadius="sm" bg="surface.subtle" minW={0}>
              <Box h="8px" borderRadius="sm" bg="accent" w={`${share(current.tasks_done, current.tasks)}%`} />
            </Box>
            <Text as="span" fontFamily="mono" fontSize="12px" color="ink.subtle" flexShrink={0}>
              {current.tasks_done} / {current.tasks}
            </Text>
          </Flex>
        </Box>
      ) : (
        <Box px="lg" py="lg">
          <Text fontSize="13px" color="ink.muted">
            No sprint is running. Planning the next one starts the board again.
          </Text>
        </Box>
      )}

      <SimpleGrid
        sx={byPage({
          base: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
          sm: { gridTemplateColumns: `repeat(${sprints.by_status.length}, minmax(0, 1fr))` },
        })}
        gap="lg"
        px="lg"
        py="md"
      >
        {sprints.by_status.map((row) => (
          <Figure key={row.status} value={row.sprints} label={row.label} />
        ))}
      </SimpleGrid>
    </RecordFrame>
  )
}

/** Nothing planned is nothing done, not a full bar. */
function share(done: number, total: number): number {
  return total > 0 ? Math.round((done / total) * 100) : 0
}
