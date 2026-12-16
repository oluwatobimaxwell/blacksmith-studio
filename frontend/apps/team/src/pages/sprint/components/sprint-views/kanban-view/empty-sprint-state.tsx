import { Flex, Text } from '@blacksmith/ui-kit'
import { LIST_EMPTY_COPY } from '../../../utils'

/** The To-do lane of a board with no tasks, saying what the list says when it is empty: the empty state belongs at
 *  the work surface, not above it. */
export function EmptySprintState() {
  return (
    <Flex
      align="center"
      justify="center"
      direction="column"
      gap="xs"
      py="lg"
      px="md"
      borderRadius="sm"
      border="1px dashed"
      borderColor="border.subtle"
      minH="80px"
    >
      <Text
        as="span"
        fontFamily="mono"
        fontSize="10.5px"
        fontWeight={600}
        color="ink.faint"
        textTransform="uppercase"
        letterSpacing="0.14em"
      >
        {LIST_EMPTY_COPY.all.title}
      </Text>
      <Text as="span" fontSize="12px" color="ink.muted" lineHeight="1.5" textAlign="center" maxW="220px">
        {LIST_EMPTY_COPY.all.description}
      </Text>
    </Flex>
  )
}
