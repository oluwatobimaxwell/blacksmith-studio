import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { Button, Flex, Text, WorkingAvatar } from '@blacksmith/ui-kit'
import { useProjectLinks } from '../../project-links'
import { RunElapsed } from '../run-elapsed'
import { isRunWorking } from '../run-status'
import { taskSaid } from '../task-said'
import type { TaskRunRow } from '../use-task-runs'

/** The work on a task while a teammate has it: who, what they are doing,
 *  for how long, and the way into the studio to watch it. Nothing while
 *  nobody has it. */
export function TaskPreviewWork({ row }: { row: TaskRunRow }) {
  const links = useProjectLinks()
  const { run, teammate } = row
  if (!run) return null
  const isWorking = isRunWorking(run)

  return (
    <Flex direction="column" gap="sm" p="sm" borderRadius="md" bg={isWorking ? 'success.soft' : 'surface.subtle'}>
      <Flex align="center" gap="sm">
        <WorkingAvatar
          name={teammate?.name ?? run.agentSlug}
          src={teammate?.avatar_url || undefined}
          size="xs"
          isWorking={isWorking}
        />
        <Text flex={1} minW={0} fontSize="12px" color="ink.muted" noOfLines={1}>
          {taskSaid(row)}
        </Text>
        <RunElapsed since={run.since} />
      </Flex>
      {links.taskStudio && (
        <Button
          as={Link}
          to={links.taskStudio(run.sprintId, run.taskId)}
          variant={isWorking ? 'primary' : 'secondary'}
          size="sm"
          rightIcon={<ArrowUpRight size={14} aria-hidden />}
        >
          Open studio
        </Button>
      )}
    </Flex>
  )
}
