import { Flex, type FlexProps } from '@chakra-ui/react'

/** A row of a chat card: flush to its edges, a hairline above it. */
export function ChatCardRow({ children, ...rest }: FlexProps) {
  return (
    <Flex
      direction="column"
      gap="xs"
      px="md"
      py="12px"
      borderTopWidth="1px"
      borderColor="border.subtle"
      minW={0}
      {...rest}
    >
      {children}
    </Flex>
  )
}
