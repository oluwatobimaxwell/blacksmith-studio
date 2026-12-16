import type { CodeNote, DesignNoteStateEnum } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import type { StudioPerson } from '../../../run/utils/run-clock/studio-cast'
import { designNoteMover } from '../../../design/utils/design-note-mover'
import { startCodeNoteDrag } from '../../../composer/utils/code-note-drag'
import { DesignNoteActions } from '../../../design/components/design-notes/design-note-actions'
import { NoteHoverPreview } from '../../../design/components/design-notes/note-hover-preview'
import { NoteRow } from '../../../design/components/design-notes/note-row'
import { CodeNotePlace } from './code-note-place'
import { CodeNoteQuote } from './code-note-quote'

interface Props {
  note: CodeNote
  /** Moves it on; left out where the reader may not. */
  onMove?: (next: DesignNoteStateEnum) => void
  /** Passes it to the teammate's chat; left out where it cannot go. Where it can, the row drags onto the chat. */
  onSend?: () => void
  /** Who it goes to, shown as the way to send it. */
  teammate?: StudioPerson
  /** Opens the file at its lines; left out under the lines themselves. */
  onShow?: () => void
  /** Its lines no longer read as they did, so it is not drawn on the diff. */
  isOutdated?: boolean
}

/** One review comment as a row of the table: the file and lines it is on, what it says, who wrote it and when. Rested
 *  on, it previews whole with the lines it quotes. */
export function CodeNoteCard({ note, onMove, onSend, teammate, onShow, isOutdated = false }: Props) {
  const mover = designNoteMover(note)
  const place = (
    <>
      {onShow && <CodeNotePlace note={note} onShow={onShow} />}
      {isOutdated && (
        <Text as="span" fontSize="11px" color="warning" flexShrink={0}>
          Outdated
        </Text>
      )}
    </>
  )
  return (
    <NoteHoverPreview
      state={note.state}
      place={place}
      text={note.text}
      extra={note.quote ? <CodeNoteQuote quote={note.quote} /> : undefined}
      author={note.author}
      createdAt={note.created_at}
      mover={mover}
    >
      <NoteRow
        state={note.state}
        place={place}
        text={
          <Text fontSize="13px" color="ink" noOfLines={1}>
            {note.text}
          </Text>
        }
        author={note.author}
        createdAt={note.created_at}
        actions={<DesignNoteActions state={note.state} onMove={onMove} onSend={onSend} teammate={teammate} />}
        onDragStart={onSend && ((event) => startCodeNoteDrag(event.dataTransfer, note.id))}
      />
    </NoteHoverPreview>
  )
}
