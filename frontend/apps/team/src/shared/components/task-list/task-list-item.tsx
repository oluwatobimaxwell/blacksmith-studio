import { memo } from 'react'
import { Box, Grid } from '@chakra-ui/react'
import { GitPullRequest, MessageSquare } from 'lucide-react'
import { Flex, Text, Tooltip, useTextStyle } from '@blacksmith/ui-kit'
import { PullRequestStatusEnum, type Task } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import { TaskPreview } from '@blacksmith/common/task-runs'
import { useTaskDrag } from '@/features/studio-panel'
import { statusBesideLane } from '@/shared/utils/task-lanes'
import { TASK_LIST_COLUMNS } from './task-list-columns'
import { TaskAssignees } from './task-assignees'
import { TaskDomainTag } from './task-domain-tag'

interface TaskListItemProps {
  task: Task
  isYours: boolean
  /** Sets the task apart with an icon after its title, named on hover. */
  mark?: string
  onClick?: (task: Task) => void
}

/**
 * One task as a row of the list, its columns lined up with every other row's: its status, its code, its title, the
 * kind of work, its open pull request, who is on it, and when it last moved. The heading above already says the lane,
 * so a status only shows in words where it differs from it, as Walkthrough does under In review. It drags onto the
 * studio panel beside the page, to be worked there, and shows the task's preview while rested on.
 */
export const TaskListItem = memo(function TaskListItem({ task, isYours, mark, onClick }: TaskListItemProps) {
  const codeStyle = useTextStyle('taskCode')
  const prIsOpen =
    !!task.github_pr_number &&
    task.pull_request_status !== PullRequestStatusEnum.MERGED &&
    task.pull_request_status !== PullRequestStatusEnum.CLOSED
  const ownStatus = statusBesideLane(task.status)
  const drag = useTaskDrag(task)

  return (
    <TaskPreview task={task}>
      <Grid
        draggable
        onDragStart={drag}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onClick={onClick ? () => onClick(task) : undefined}
        // `role="button"` owes the keyboard what a real button gives
        // for free. The row is a div because it holds a nested link-like
        // avatar stack, which a <button> may not contain.
        onKeyDown={
          onClick
            ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onClick(task)
                }
              }
            : undefined
        }
        templateColumns={TASK_LIST_COLUMNS}
        alignItems="center"
        columnGap={{ base: 'sm', md: 'md' }}
        px={{ base: 'md', md: 'lg' }}
        py="sm"
        minH="48px"
        borderTopWidth="1px"
        borderColor="border.subtle"
        cursor={onClick ? 'pointer' : 'default'}
        transition="background-color 0.12s ease"
        _hover={onClick ? { bg: 'surface.subtle' } : undefined}
        _focusVisible={{ outline: '2px solid', outlineColor: 'accent', outlineOffset: '-2px' }}
      >
        <TaskStatusIcon status={task.status} size={13} />

        <Text
          as="span"
          fontFamily="mono"
          fontSize="11.5px"
          fontWeight={600}
          color={isYours ? 'ink' : 'ink.muted'}
          data-yours={isYours || undefined}
          whiteSpace="nowrap"
          sx={codeStyle}
        >
          {task.code}
        </Text>

        <Flex align="center" gap="sm" minW={0}>
          <Text as="span" fontSize="13.5px" color="ink" noOfLines={1} minW={0}>
            {task.title}
          </Text>
          {ownStatus && (
            <Text as="span" fontSize="11.5px" fontWeight={500} color="ink.muted" flexShrink={0}>
              {ownStatus}
            </Text>
          )}
          {mark && (
            <Tooltip label={mark} placement="top" openDelay={200}>
              <Box as="span" display="inline-flex" flexShrink={0} color="accent" aria-label={mark} role="img">
                <MessageSquare size={13} strokeWidth={2} aria-hidden />
              </Box>
            </Tooltip>
          )}
        </Flex>

        <Box display={{ base: 'none', md: 'block' }} minW={0}>
          <TaskDomainTag domain={task.domain} />
        </Box>

        <Flex display={{ base: 'none', md: 'flex' }} align="center" gap="xs" color="warning">
          {prIsOpen && (
            <>
              <GitPullRequest size={13} strokeWidth={1.75} aria-hidden />
              <Text as="span" fontSize="12px" sx={{ fontFeatureSettings: '"tnum"' }}>
                #{task.github_pr_number}
              </Text>
            </>
          )}
        </Flex>

        <Box display={{ base: 'none', md: 'block' }} minW={0}>
          <TaskAssignees task={task} isYours={isYours} variant="table" />
        </Box>

        <Text
          as="span"
          display={{ base: 'none', md: 'block' }}
          fontSize="12px"
          color="ink.faint"
          textAlign="right"
          whiteSpace="nowrap"
        >
          {formatRelativeTime(task.updated_at)}
        </Text>
      </Grid>
    </TaskPreview>
  )
})
