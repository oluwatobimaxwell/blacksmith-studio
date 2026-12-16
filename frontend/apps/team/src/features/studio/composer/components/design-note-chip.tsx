import { Box } from '@chakra-ui/react'
import { Image } from 'lucide-react'
import type { DesignNote } from '@blacksmith/api'
import { Flex, Text } from '@blacksmith/ui-kit'
import { DESIGN_NOTE_STATES } from '../../design/utils/design-note-states'
import { noteRef } from '../utils/note-ref'
import { ComposerChip } from './composer-chip'

interface Props {
  note: DesignNote
  onRemove: () => void
}

/** A design note waiting to go with the next message: its state, the start of what it says, and whether it has a
 *  picture. */
export function DesignNoteChip({ note, onRemove }: Props) {
  return (
    <ComposerChip tooltip={note.text} onRemove={onRemove} removeLabel={`Remove design note ${noteRef(note)}`}>
      <Box aria-hidden flexShrink={0} w="6px" h="6px" borderRadius="full" bg={DESIGN_NOTE_STATES[note.state].dot} />
      <Text as="span" fontSize="12px" color="ink" noOfLines={1} minW={0}>
        {note.text}
      </Text>
      {note.picture_url && (
        <Flex color="ink.faint" flexShrink={0} aria-label="With a picture">
          <Image size={11} aria-hidden />
        </Flex>
      )}
    </ComposerChip>
  )
}
