import type { DesignNotesState } from '../../hooks/use-design-notes'
import type { DesignNoteGroup as Group } from '../../utils/design-note-states'
import { DesignNotesList } from './design-notes-list'
import { NoteGroup } from './note-group'

interface Props {
  group: Group
  notes: DesignNotesState
}

/** One state's design notes under its heading and count. */
export function DesignNoteGroup({ group, notes }: Props) {
  return (
    <NoteGroup state={group.state} heading={group.heading} count={group.notes.length}>
      <DesignNotesList
        notes={group.notes}
        canReview={notes.canReview}
        onMove={notes.move}
        onShow={notes.show}
        onDraw={notes.redraw.start}
        onSend={notes.toChat?.send}
        teammate={notes.toChat?.teammate}
      />
    </NoteGroup>
  )
}
