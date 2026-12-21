import { Flex, Text, useLayerStyle } from '@blacksmith/ui-kit'

/**
 * What an empty lane says.
 *
 * "Nothing here yet" is true of every empty column and teaches nobody
 * anything. An empty *In review* column is the best possible place to
 * explain what in-review means: there is room for the sentence, and
 * the person reading it is looking straight at the word they do not
 * know. A theme's `boardLaneEmpty` can redraw its frame.
 */
export function LaneEmpty({ text }: { text: string }) {
  const frameStyle = useLayerStyle('boardLaneEmpty')
  return (
    <Flex
      align="center"
      justify="center"
      py="lg"
      px="md"
      borderRadius="sm"
      border="1px dashed"
      borderColor="border.subtle"
      minH="80px"
      sx={frameStyle}
    >
      <Text as="span" fontSize="12px" color="ink.faint" lineHeight="1.6" textAlign="center">
        {text}
      </Text>
    </Flex>
  )
}
