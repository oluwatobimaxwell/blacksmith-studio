import { PlaceLink } from '@blacksmith/common/place'
import { HStack, VStack } from '@chakra-ui/react'
import { Badge, Link, Text } from '@blacksmith/ui-kit'
import type { StudioDraftRow } from '@blacksmith/api'

interface DraftRowProps {
  draft: StudioDraftRow
  href: string
}

/** A sprint still being planned, and the way back into its plan. */
export function DraftRow({ draft, href }: DraftRowProps) {
  const tasks = draft.task_count
  return (
    <HStack as="li" justify="space-between" spacing="md" py="sm">
      <VStack align="stretch" spacing="2px" minW={0}>
        <Link as={PlaceLink} to={href} fontWeight={600} fontSize="14px">
          {draft.name}
        </Link>
        <Text fontSize="13px" color="ink.muted" noOfLines={1}>
          {draft.goal || 'No goal yet'}
        </Text>
      </VStack>
      <Badge intent="neutral" size="sm">
        {tasks} {tasks === 1 ? 'task' : 'tasks'}
      </Badge>
    </HStack>
  )
}
