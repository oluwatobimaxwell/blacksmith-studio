import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

/** A label and its value, on one line. */
export function MachineFact({ label, value }: { label: string; value: string }) {
  return (
    <Flex
      justify="space-between"
      gap="md"
      py="6px"
      borderBottom="1px solid"
      borderColor="border.subtle"
      _last={{ borderBottom: 0 }}
    >
      <Text fontSize="12.5px" color="ink.muted" flexShrink={0}>
        {label}
      </Text>
      <Text fontSize="12.5px" textAlign="right" noOfLines={1} title={value}>
        {value}
      </Text>
    </Flex>
  )
}
