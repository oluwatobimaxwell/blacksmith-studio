import { AvatarStack, Flex, Text } from '@blacksmith/ui-kit'
import type { TeamAtWorkRow } from '../../utils'

/** The team members with nothing on, folded into one line: their faces, and who they are. */
export function TeamIdleRow({ idle, line }: { idle: TeamAtWorkRow[]; line: string }) {
  return (
    <Flex
      as="li"
      align="center"
      gap="md"
      py="sm"
      borderTopWidth="1px"
      borderColor="border.subtle"
      _first={{ borderTopWidth: 0 }}
    >
      <AvatarStack
        items={idle.map((row) => ({
          key: row.id,
          name: row.name,
          src: row.avatarUrl,
          tooltip: `${row.name} · ${row.role}`,
        }))}
        size="xs"
        max={4}
      />
      <Text as="span" fontSize="12.5px" lineHeight="1.45" color="ink.muted" noOfLines={2} flex={1} minW={0}>
        {line}
      </Text>
    </Flex>
  )
}
