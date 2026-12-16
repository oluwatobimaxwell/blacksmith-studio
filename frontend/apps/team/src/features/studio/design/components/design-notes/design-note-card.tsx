import { Box } from '@chakra-ui/react'
import { Image } from 'lucide-react'
import type { DesignNote, DesignNoteStateEnum } from '@blacksmith/api'
import type { StudioPerson } from '../../../run/utils/run-clock/studio-cast'
import { Flex, Text, useDisclosure } from '@blacksmith/ui-kit'
import { designNoteMover } from '../../utils/design-note-mover'
import { noteElementOf } from '../../utils/note-element'
import { startDesignNoteDrag } from '../../../composer/utils/design-note-drag'
import { DesignNoteActions } from './design-note-actions'
import { DesignNoteDialog } from './design-note-dialog'
import { DesignNotePlace } from './design-note-place'
import { NoteElementChip } from './note-element-chip'
import { NoteHoverPreview } from './note-hover-preview'
import { NoteRow } from './note-row'
import { NoteShot } from './note-shot'

interface Props {
  note: DesignNote
  canReview: boolean
  onMove: (next: DesignNoteStateEnum) => void
  /** Takes the frame to the page the note was written on. Left out where there is no frame. */
  onShow?: () => void
  /** Draws on the note's screenshot again. Left out where it cannot be. */
  onDraw?: () => void
  /** Passes the note to the teammate's chat. Left out where it cannot go; where it can, the row drags onto the chat. */
  onSend?: () => void
  /** Who it goes to, shown as the way to send it. */
  teammate?: StudioPerson
}

/** One note as a row of the table: the page at its width and the element, what the reviewer saw (marked where it has a
 *  screenshot), who wrote it and when. Rested on, it previews whole with its screenshot; the words open it. */
export function DesignNoteCard({ note, canReview, onMove, onShow, onDraw, onSend, teammate }: Props) {
  const drawOn = canReview && note.source_url ? onDraw : undefined
  const dialog = useDisclosure()
  const element = noteElementOf(note)
  const place = (
    <>
      <DesignNotePlace note={note} onShow={onShow} />
      {element && <NoteElementChip element={element} />}
    </>
  )
  return (
    <>
      <NoteHoverPreview
        state={note.state}
        place={place}
        text={note.text}
        extra={note.picture_url ? <NoteShot url={note.picture_url} /> : undefined}
        author={note.author}
        createdAt={note.created_at}
        mover={designNoteMover(note)}
      >
        <NoteRow
          state={note.state}
          place={place}
          text={
            <Box
              as="button"
              type="button"
              display="block"
              w="full"
              textAlign="left"
              borderRadius="sm"
              _focusVisible={{ boxShadow: 'outline', outline: 'none' }}
              onClick={dialog.onOpen}
            >
              <Flex align="center" gap="xs" minW={0}>
                <Text as="span" fontSize="13px" color="ink" noOfLines={1} minW={0}>
                  {note.text}
                </Text>
                {note.picture_url && (
                  <Box as="span" flexShrink={0} color="ink.faint" aria-label="Has a screenshot" role="img">
                    <Image size={12} aria-hidden />
                  </Box>
                )}
              </Flex>
            </Box>
          }
          author={note.author}
          createdAt={note.created_at}
          actions={
            canReview ? (
              <DesignNoteActions state={note.state} onMove={onMove} onSend={onSend} teammate={teammate} />
            ) : null
          }
          onDragStart={onSend && ((event) => startDesignNoteDrag(event.dataTransfer, note.id))}
        />
      </NoteHoverPreview>
      <DesignNoteDialog
        note={note}
        isOpen={dialog.isOpen}
        onClose={dialog.onClose}
        canReview={canReview}
        onMove={onMove}
        onShow={onShow}
        onDraw={drawOn}
        onSend={onSend}
        teammate={teammate}
      />
    </>
  )
}
