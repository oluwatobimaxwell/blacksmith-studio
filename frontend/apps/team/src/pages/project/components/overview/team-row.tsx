import { Box } from '@chakra-ui/react'
import { Avatar, Button, Flex, RecordRow, Text } from '@blacksmith/ui-kit'
import { ACTIVITY_DOT, type TeamAtWorkRow } from '../../utils'

/** One person or teammate as a row of the page's list: face and presence, name and role, what they are on, and for how
 *  long. The reader's own row opens every task of theirs. */
export function TeamRow({ row, onOpenMyTasks }: { row: TeamAtWorkRow; onOpenMyTasks?: () => void }) {
  return (
    <RecordRow
      isOnPage
      hasNestedControls={Boolean(onOpenMyTasks)}
      start={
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
            borderColor="surface.canvas"
            bg={ACTIVITY_DOT[row.activity]}
            aria-hidden
          />
        </Box>
      }
      title={row.name}
      titleAfter={
        row.role && (
          <Text as="span" fontSize="13px" color="ink.faint" noOfLines={1}>
            {row.role}
          </Text>
        )
      }
      subtitle={row.doing}
      end={
        (row.since || onOpenMyTasks) && (
          <Flex align="center" gap="sm">
            {row.since && (
              <Text as="span" fontSize="13px" color="success">
                {row.since}
              </Text>
            )}
            {onOpenMyTasks && (
              <Button variant="secondary" size="xs" onClick={onOpenMyTasks}>
                My tasks
              </Button>
            )}
          </Flex>
        )
      }
    />
  )
}
