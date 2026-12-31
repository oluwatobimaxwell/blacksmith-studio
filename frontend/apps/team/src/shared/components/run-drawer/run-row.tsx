import { ChevronRight } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { RecordRow, Text } from '@blacksmith/ui-kit'
import type { ActiveRun } from '@/api/hooks/tasks'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { THE_AGENT } from '@/shared/utils/the-agent'
import { AgentAvatar } from '../agent-avatar'
import { RunElapsed, RunStateLine, isRunWorking } from '@blacksmith/common/task-runs'

interface Props {
  run: ActiveRun
  onNavigate: () => void
}

/**
 * The agent at work: the ticket, who has it, what they are doing and
 * for how long. The whole row opens the work area; the drawer closes on
 * the way, since arriving at a fullscreen page under a drawer reads as a
 * page that failed to load.
 */
export function RunRow({ run, onNavigate }: Props) {
  const p = useBuildPath()
  const name = THE_AGENT.name
  const isWorking = isRunWorking(run)

  return (
    <Box onClick={onNavigate}>
      <RecordRow
        to={p.build(Path.TaskStudio, { sprintId: run.sprintId, taskId: run.taskId })}
        aria-label={`${name} on ${run.taskTitle || 'an untitled ticket'}, open its studio`}
      >
        <Flex align="flex-start" gap="md" w="full" minW={0}>
          <AgentAvatar size="md" isWorking={isWorking} />
          <Flex direction="column" gap="2px" flex={1} minW={0}>
            <Text fontSize="13.5px" fontWeight={600} color="ink" noOfLines={1}>
              {run.taskTitle || 'An untitled ticket'}
            </Text>
            <Flex align="center" gap="xs" minW={0}>
              <Text fontSize="12px" color="ink.subtle" noOfLines={1}>
                {name}
              </Text>
              {run.taskCode && (
                <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" flexShrink={0}>
                  · {run.taskCode}
                </Text>
              )}
            </Flex>
            <Box mt="xs">
              <RunStateLine run={run} />
            </Box>
          </Flex>
          <Flex direction="column" align="flex-end" gap="xs" flexShrink={0}>
            <RunElapsed since={run.since} />
            <Box color="ink.faint" display="inline-flex" mt="auto">
              <ChevronRight size={15} aria-hidden />
            </Box>
          </Flex>
        </Flex>
      </RecordRow>
    </Box>
  )
}
