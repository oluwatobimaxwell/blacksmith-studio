import { Flex } from '@chakra-ui/react'
import { FrameworkMark } from '@/shared/components/stack-picker'

/**
 * A framework's logo, on a tile of its own.
 *
 * The marks are the ones the setup flow already draws — monochrome,
 * inheriting text colour, so a panel that names three of them is not
 * three imported brand palettes deep. The tile is what makes a column
 * of them read as a set: at 18px on bare background they float, and
 * the two that are boxed badges and the two that are not would look
 * like a mistake rather than a distinction.
 */
export function MarkTile({ value }: { value: string }) {
  return (
    <Flex
      align="center"
      justify="center"
      boxSize="36px"
      flexShrink={0}
      borderRadius="md"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface.paper"
      color="ink.muted"
    >
      <FrameworkMark value={value} size={20} />
    </Flex>
  )
}
