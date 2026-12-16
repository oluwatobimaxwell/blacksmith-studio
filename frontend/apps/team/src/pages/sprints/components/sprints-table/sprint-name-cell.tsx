import type { Sprint } from '@blacksmith/api'
import { sprintCode } from '@blacksmith/common/utils'
import { Flex, Text } from '@blacksmith/ui-kit'

/** A sprint's code and name, with its goal under them. */
export function SprintNameCell({ sprint }: { sprint: Sprint }) {
  return (
    <Flex direction="column" gap="2px" minW={0}>
      <Flex align="baseline" gap="sm" minW={0}>
        <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" flexShrink={0}>
          {sprintCode(sprint.number)}
        </Text>
        <Text as="span" fontSize="13.5px" fontWeight={500} color="ink" noOfLines={1}>
          {sprint.name}
        </Text>
      </Flex>
      {sprint.goal && (
        <Text as="span" fontSize="12px" color="ink.muted" noOfLines={1}>
          {sprint.goal}
        </Text>
      )}
    </Flex>
  )
}
