import { memo } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import { TaskPreview } from '@blacksmith/common/task-runs'

interface Props {
  task: Task
  href: string
  /** The ticket the page is on. */
  isCurrent: boolean
}

/** One of the sprint's tickets in its panel: where it stands, its code and its title; pressed, the page turns to it; rested on, its preview shows. */
export const SprintPanelTaskRow = memo(function SprintPanelTaskRow({ task, href, isCurrent }: Props) {
  return (
    <TaskPreview task={task} placement="right-start">
      <Flex
        as={RouterLink}
        to={href}
        aria-current={isCurrent ? 'page' : undefined}
        align="center"
        gap="sm"
        px="lg"
        py="7px"
        minW={0}
        bg={isCurrent ? 'surface.raised' : undefined}
        boxShadow={isCurrent ? 'inset 2px 0 0 var(--chakra-colors-accent)' : undefined}
        _hover={{ bg: 'surface.subtle', textDecoration: 'none' }}
        _focusVisible={{ outline: '2px solid var(--chakra-colors-accent)', outlineOffset: '-2px' }}
      >
        <TaskStatusIcon status={task.status} size={13} />
        <Text as="span" fontFamily="mono" fontSize="11.5px" color="ink.faint" flexShrink={0}>
          {task.code}
        </Text>
        <Text
          as="span"
          fontSize="13px"
          color={isCurrent ? 'ink' : 'ink.muted'}
          fontWeight={isCurrent ? 500 : 400}
          noOfLines={1}
          minW={0}
        >
          {task.title}
        </Text>
      </Flex>
    </TaskPreview>
  )
})
