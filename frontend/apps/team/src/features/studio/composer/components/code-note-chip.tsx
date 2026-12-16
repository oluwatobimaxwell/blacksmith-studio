import { Box } from '@chakra-ui/react'
import type { CodeNote } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { DESIGN_NOTE_STATES } from '../../design/utils/design-note-states'
import { lineRangeLabel } from '../utils/code-references'
import { noteRef } from '../utils/note-ref'
import { splitPath } from '../../utils/split-path'
import { ComposerChip } from './composer-chip'

interface Props {
  note: CodeNote
  onRemove: () => void
}

/** A review comment waiting to go with the next message: its state, its file and lines, and the start of what it
 *  says. */
export function CodeNoteChip({ note, onRemove }: Props) {
  return (
    <ComposerChip tooltip={note.text} onRemove={onRemove} removeLabel={`Remove review comment ${noteRef(note)}`}>
      <Box aria-hidden flexShrink={0} w="6px" h="6px" borderRadius="full" bg={DESIGN_NOTE_STATES[note.state].dot} />
      <Text as="span" fontSize="11.5px" fontFamily="mono" color="ink.muted" flexShrink={0}>
        {splitPath(note.path).name} {lineRangeLabel(note.start_line, note.end_line)}
      </Text>
      <Text as="span" fontSize="12px" color="ink" noOfLines={1} minW={0}>
        {note.text}
      </Text>
    </ComposerChip>
  )
}
