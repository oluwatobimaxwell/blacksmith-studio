import { Image, Palette } from 'lucide-react'
import type { DesignNote } from '@blacksmith/api'
import { AttachmentCard, IconTile } from '@blacksmith/ui-kit'
import { DESIGN_NOTE_STATES } from '../../design/utils/design-note-states'
import { noteRef } from '../utils/note-ref'

interface Props {
  note: DesignNote
  onRemove: () => void
}

/** A design note waiting to go with the next message: the start of what it says, its state, and whether it has a
 *  picture. */
export function DesignNoteChip({ note, onRemove }: Props) {
  const state = DESIGN_NOTE_STATES[note.state]
  return (
    <AttachmentCard
      mark={<IconTile icon={note.picture_url ? Image : Palette} color={state.dot} />}
      title={note.text}
      meta={`Design note, ${state.label.toLowerCase()}`}
      tooltip={note.text}
      onRemove={onRemove}
      removeLabel={`Remove design note ${noteRef(note)}`}
    />
  )
}
