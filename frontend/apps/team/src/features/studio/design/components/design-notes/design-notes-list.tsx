import { Box } from '@chakra-ui/react'
import type { DesignNote, DesignNoteStateEnum } from '@blacksmith/api'
import type { StudioPerson } from '../../../run/utils/run-clock/studio-cast'
import { DesignNoteCard } from './design-note-card'

interface Props {
  notes: readonly DesignNote[]
  canReview: boolean
  onMove: (noteId: string, next: DesignNoteStateEnum) => void
  /** Takes the frame to a note's page, on the Design page. */
  onShow?: (note: DesignNote) => void
  /** Draws on a note's screenshot again, on the Design page. */
  onDraw?: (note: DesignNote) => void
  /** Passes a note to the teammate's chat, where it can go. */
  onSend?: (note: DesignNote) => void
  /** Who they go to, shown as the way to send one. */
  teammate?: StudioPerson
}

/** Design notes as rows, as the notes panel and the overview list them. */
export function DesignNotesList({ notes, canReview, onMove, onShow, onDraw, onSend, teammate }: Props) {
  return (
    <Box>
      {notes.map((note) => (
        <DesignNoteCard
          key={note.id}
          note={note}
          canReview={canReview}
          onMove={(next) => onMove(note.id, next)}
          onShow={onShow && (() => onShow(note))}
          onDraw={onDraw && (() => onDraw(note))}
          onSend={onSend && (() => onSend(note))}
          teammate={teammate}
        />
      ))}
    </Box>
  )
}
