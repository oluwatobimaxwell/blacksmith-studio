import { Flex, Heading, MetaRow, Text } from '@blacksmith/ui-kit'
import type { Sprint } from '@blacksmith/api'
import { sprintHeadline } from '../../utils'
import { SprintCodeChip } from './sprint-code-chip'

/** Which sprint this is and where it stands, on one line: its code, its name, and its tasks against its days. */
export function SprintIdentity({ sprint }: { sprint: Sprint }) {
  return (
    <Flex align="center" gap="sm" flex={1} minW={0}>
      <SprintCodeChip number={sprint.number} />
      <MetaRow
        gap="sm"
        fontFamily="body"
        flexWrap="nowrap"
        minW={0}
        items={[
          <Heading key="name" as="h1" size="xl" noOfLines={1}>
            {sprint.name}
          </Heading>,
          <Text key="headline" as="span" fontSize="13.5px" color="ink.subtle" noOfLines={1}>
            {sprintHeadline(sprint)}
          </Text>,
        ]}
      />
    </Flex>
  )
}
