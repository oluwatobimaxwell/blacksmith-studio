import { Flex } from '@blacksmith/ui-kit'

/** Something on the doc the reader has not seen yet. */
export function DocUnreadDot() {
  return <Flex w="8px" h="8px" borderRadius="full" bg="accent" aria-label="Not read yet" role="img" flexShrink={0} />
}
