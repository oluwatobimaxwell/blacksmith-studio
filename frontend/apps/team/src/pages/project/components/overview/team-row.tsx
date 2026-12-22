import { Box } from '@chakra-ui/react'
import { Avatar, RecordRow, Text } from '@blacksmith/ui-kit'
import { ACTIVITY_DOT, type TeamAtWorkRow } from '../../utils'

/** One person or teammate as a line of the page's list: face and presence, name and role, and what they are on at the
 *  end. The reader's own row opens every task of theirs. */
export function TeamRow({ row, onOpenMyTasks }: { row: TeamAtWorkRow; onOpenMyTasks?: () => void }) {
  return (
    <RecordRow
      isOnPage
      isRoomy
      onClick={onOpenMyTasks}
      start={
        <Box position="relative" flexShrink={0}>
          <Avatar size="xs" name={row.name} src={row.avatarUrl} />
          <Box
            position="absolute"
            right="-1px"
            bottom="-1px"
            w="8px"
            h="8px"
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
      end={
        <Text as="span" fontSize="13px" color="ink.faint" noOfLines={1}>
          {row.doing}
        </Text>
      }
    />
  )
}
