import { DesignNoteStateEnum, type DesignNote } from '@blacksmith/api'
import { DESIGN_NOTE_STATES } from './design-note-states'

export interface DesignNoteTally {
  total: number
  resolved: number
  /** Fixed by the teammate, waiting for the reviewer to confirm. */
  toConfirm: number
  open: number
}

/** How far a ticket's design notes have come: how many are resolved of all of them, and where the rest stand. */
export function tallyDesignNotes(notes: readonly Pick<DesignNote, 'state'>[]): DesignNoteTally {
  const count = (state: DesignNoteStateEnum) => notes.filter((note) => note.state === state).length
  return {
    total: notes.length,
    resolved: count(DesignNoteStateEnum.RESOLVED),
    toConfirm: count(DesignNoteStateEnum.ADDRESSED),
    open: count(DesignNoteStateEnum.OPEN),
  }
}

/** The notes not yet resolved, by where they stand, as the progress strip lists them: only the states that have some. */
export function unresolvedParts(tally: DesignNoteTally): { count: number; label: string; dot: string }[] {
  return [
    { count: tally.open, label: 'open', dot: DESIGN_NOTE_STATES[DesignNoteStateEnum.OPEN].dot },
    { count: tally.toConfirm, label: 'to confirm', dot: DESIGN_NOTE_STATES[DesignNoteStateEnum.ADDRESSED].dot },
  ].filter((part) => part.count > 0)
}
