import { Flex, Text } from '@blacksmith/ui-kit'

export function CommentTombstone() {
  return (
    <Flex align="center" py="sm" px="sm" mx="-sm">
      <Text as="span" fontSize="12.5px" color="ink.faint" fontStyle="italic">
        Comment deleted
      </Text>
    </Flex>
  )
}
