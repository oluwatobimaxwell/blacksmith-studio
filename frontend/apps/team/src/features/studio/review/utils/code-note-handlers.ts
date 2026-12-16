import type { CodeNote, DesignNoteStateEnum } from '@blacksmith/api'
import type { StudioPerson } from '../../run/utils/run-clock/studio-cast'

interface Review {
  move: (noteId: string, next: DesignNoteStateEnum) => void
}

interface Chat {
  teammate: StudioPerson
  attachNotes: (noteIds: readonly string[]) => void
}

/** What can be done with one comment where it shows: moved on by whoever may, and passed to the teammate, dragged or
 *  sent, where the reader chats. */
export function codeNoteHandlers(note: CodeNote, review: Review, chat: Chat | null) {
  return {
    onMove: note.can_move ? (next: DesignNoteStateEnum) => review.move(note.id, next) : undefined,
    onSend: chat ? () => chat.attachNotes([note.id]) : undefined,
    teammate: chat?.teammate,
  }
}
