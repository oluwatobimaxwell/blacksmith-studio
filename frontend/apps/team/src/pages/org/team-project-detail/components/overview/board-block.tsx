import { Box, SimpleGrid } from '@chakra-ui/react'
import { DistributionBars, RecordFrame } from '@blacksmith/ui-kit'
import type { ProjectTasks } from '@blacksmith/api'
import { taskBars } from './utils/to-bars'
import { Figure } from './figure'
import { byPage } from '@/shared/utils'

/**
 * What the board looks like: every lane with its count, and the four
 * figures that say whether the work is moving.
 *
 * "Open" is neither done nor cancelled — counting only `done` as
 * finished reads a dropped ticket as still owed.
 */
export function BoardBlock({ tasks }: { tasks: ProjectTasks }) {
  return (
    <RecordFrame>
      <SimpleGrid
        gap="lg"
        px="lg"
        py="lg"
        sx={byPage({
          base: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
          sm: { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' },
        })}
      >
        <Figure value={tasks.total} label="tickets" />
        <Figure value={tasks.open} label="still open" />
        <Figure
          value={tasks.completed}
          label={`shipped · ${tasks.days}d`}
          tone={tasks.completed > 0 ? 'accent' : undefined}
        />
        <Figure
          value={tasks.unassigned_open}
          label="nobody on them"
          tone={tasks.unassigned_open > 0 ? 'warning' : undefined}
        />
      </SimpleGrid>

      <Box px="lg" py="md">
        <DistributionBars bars={taskBars(tasks.by_status)} />
      </Box>
    </RecordFrame>
  )
}
