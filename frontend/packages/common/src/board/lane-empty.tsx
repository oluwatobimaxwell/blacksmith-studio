import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  /** What its being empty means, in a few words. */
  text: string
  /** Over the words, faint: the lane's own mark. */
  icon?: ReactNode
}

/**
 * What an empty lane says, in a dashed frame: its mark, faint, over a few words on what its being empty means. The lane's name explains the state at length in its tooltip, so this does not repeat it.
 */
export function LaneEmpty({ text, icon }: Props) {
  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
      gap="sm"
      py="lg"
      px="md"
      minH="104px"
      borderRadius="sm"
      border="1px dashed"
      borderColor="border.subtle"
    >
      {icon && (
        <Flex color="ink.faint" opacity={0.6} aria-hidden>
          {icon}
        </Flex>
      )}
      <Text as="span" fontSize="12.5px" color="ink.faint" textAlign="center">
        {text}
      </Text>
    </Flex>
  )
}
