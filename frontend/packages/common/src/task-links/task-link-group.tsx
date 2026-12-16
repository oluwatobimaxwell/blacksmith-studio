import { VStack } from '@chakra-ui/react'
import type { TaskLink } from '@blacksmith/api'
import type { TaskRunRow } from '../task-runs'
import { Text } from '@blacksmith/ui-kit'
import { TaskLinkRow } from './task-link-row'

interface TaskLinkGroupProps {
  label: string
  /** What the group means, under its label. */
  hint: string
  links: TaskLink[]
  hrefOf: (link: TaskLink) => string
  rows: ReadonlyMap<string, TaskRunRow>
}

/** One direction of a task's links: what it waits on, or what waits on it. Nothing when there are none. */
export function TaskLinkGroup({ label, hint, links, hrefOf, rows }: TaskLinkGroupProps) {
  if (links.length === 0) return null
  return (
    <VStack align="stretch" spacing="xs">
      <Text fontSize="13px" fontWeight={600} color="ink">
        {label}
      </Text>
      <Text fontSize="12px" color="ink.faint">
        {hint}
      </Text>
      <VStack align="stretch" spacing="none" mt="xs">
        {links.map((link) => (
          <TaskLinkRow key={link.id} link={link} href={hrefOf(link)} row={rows.get(link.id)} />
        ))}
      </VStack>
    </VStack>
  )
}
