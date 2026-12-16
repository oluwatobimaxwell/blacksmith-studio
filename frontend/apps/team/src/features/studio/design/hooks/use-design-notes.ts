import type { DesignNote } from '@blacksmith/api'
import { useChatDesignReview, type ChatTarget } from '@/api/hooks/chat'
import { useDesignNotesChat } from '../components/design-notes/design-notes-chat-context'
import { groupDesignNotes, openNotes } from '../utils/design-note-states'
import { tallyDesignNotes } from '../utils/design-note-tally'
import { useDesignNoteMove } from './use-design-note-move'
import { useDesignPlace } from './use-design-place'
import { useNoteRedraw } from './use-note-redraw'

/** The Design page's notes, beside the site: grouped by what they need, moving a note on, drawing on a note's
 *  screenshot again, and taking the frame to the page a note was written on. Open notes go to the teammate's chat,
 *  where the reader can chat. Notes are written from the page itself (`useDesignNoteComposer`). */
export function useDesignNotes(target: ChatTarget) {
  const { state } = useChatDesignReview(target)
  const move = useDesignNoteMove(target)
  const place = useDesignPlace(target)
  const redraw = useNoteRedraw(target)
  const notes = state?.notes ?? []
  const toChat = useDesignNotesChat()
  const open = openNotes(notes)

  return {
    groups: groupDesignNotes(notes),
    total: notes.length,
    /** Resolved of all of them, and where the rest stand. */
    tally: tallyDesignNotes(notes),
    canReview: state?.can_review === true,
    move,
    redraw,
    /** Who the notes go to, and passing the open ones or one of them on; null where the reader cannot chat. */
    toChat: toChat && {
      teammateName: toChat.teammate.name,
      teammate: toChat.teammate,
      openCount: open.length,
      sendOpen: () => toChat.attach(open.map((note) => note.id)),
      send: (note: DesignNote) => toChat.attach([note.id]),
    },
    /** Opens the page a note was written on, at its width. */
    show: (note: DesignNote) => note.page_url && place.open(note.page_url, note.width),
  }
}

export type DesignNotesState = ReturnType<typeof useDesignNotes>
