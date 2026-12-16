import { Flex, LiveDot, Text } from '@blacksmith/ui-kit'
import { toneNoteColor, type NoteTone } from './tone-note-color'

interface Props {
  /** How what it notes stands; none when it says nothing good or bad. */
  tone?: NoteTone
  children: string
}

/** The line under a figure: a dot in the colour of how it stands, and the words in that colour when it is trouble. Two
 *  lines at most. */
export function ToneNote({ tone, children }: Props) {
  return (
    <Flex align="baseline" gap="xs" minW={0}>
      {tone && <LiveDot intent={tone} size="sm" pulse={false} flexShrink={0} transform="translateY(-1px)" />}
      <Text as="span" fontSize="11.5px" lineHeight="1.45" color={toneNoteColor(tone)} noOfLines={2} title={children}>
        {children}
      </Text>
    </Flex>
  )
}
