import { Box } from '@chakra-ui/react'
import { Lock } from 'lucide-react'
import { Flex } from '@blacksmith/ui-kit'
import { TASK_STATUS_META } from '../utils'
import { RunStateIcon } from './run-state-icon'
import type { TaskRunRow } from './use-task-runs'

/** A task's mark: the run's own, the same the working banner shows, while
 *  a teammate is on it; a padlock while it waits its turn; the status dot
 *  otherwise. */
export function TaskMark({ task, run }: Pick<TaskRunRow, 'task' | 'run'>) {
  return (
    <Flex w="12px" justify="center" flexShrink={0} color="ink.muted">
      {run ? (
        <RunStateIcon run={run} />
      ) : task.is_locked ? (
        <Lock size={10} aria-hidden />
      ) : (
        <Box w="6px" h="6px" borderRadius="full" bg={TASK_STATUS_META[task.status].dotColor} />
      )}
    </Flex>
  )
}
