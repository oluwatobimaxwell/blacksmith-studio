import { Box } from '@chakra-ui/react'
import { Avatar, Button, Flex, Text } from '@blacksmith/ui-kit'
import { ACTIVITY_DOT, type TeamAtWorkRow } from '../../utils'

/** One person or teammate: face and presence, name and role, what they are on, and for how long. The reader's own
 *  row opens every task of theirs. */
export function TeamRow({ row, onOpenMyTasks }: { row: TeamAtWorkRow; onOpenMyTasks?: () => void }) {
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
      <Box position="relative" flexShrink={0}>
        <Avatar size="sm" name={row.name} src={row.avatarUrl} />
        <Box
          position="absolute"
          right="-1px"
          bottom="-1px"
          w="10px"
          h="10px"
          borderRadius="full"
          borderWidth="2px"
          borderColor="surface.paper"
          bg={ACTIVITY_DOT[row.activity]}
          aria-hidden
        />
      </Box>
      <Flex direction="column" gap="2px" flex={1} minW={0}>
        <Flex align="baseline" gap="sm" minW={0}>
          <Text as="span" fontSize="13.5px" fontWeight={600} color="ink" flexShrink={0}>
            {row.name}
          </Text>
          <Text as="span" fontSize="11.5px" color="ink.faint" noOfLines={1}>
            {row.role}
          </Text>
        </Flex>
        <Text as="span" fontSize="12.5px" color="ink.muted" noOfLines={1} title={row.doing}>
          {row.doing}
        </Text>
      </Flex>
      {row.since && (
        <Text as="span" fontFamily="mono" fontSize="11px" color="success" flexShrink={0}>
          {row.since}
        </Text>
      )}
      {onOpenMyTasks && (
        <Button variant="secondary" size="xs" flexShrink={0} onClick={onOpenMyTasks}>
          My tasks
        </Button>
      )}
    </Flex>
  )
}
