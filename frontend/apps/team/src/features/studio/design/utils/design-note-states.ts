import { DesignNoteStateEnum, type DesignNote } from '@blacksmith/api'

type Intent = 'primary' | 'success' | 'warning' | 'neutral'

interface NoteAction {
  label: string
  next: DesignNoteStateEnum
  variant: 'soft' | 'subtle'
}

interface NoteState {
  label: string
  /** The heading of its group in the notes panel. */
  heading: string
  intent: Intent
  /** Where it sorts: what needs looking at first. */
  order: number
  /** Drawn faint: nothing left to do about it. */
  isDim: boolean
  /** The dot beside a note in this state. */
  dot: string
  /** Its group folds away in the notes panel until asked for. */
  folds: boolean
  /** What the reviewer can do with a note in this state. */
  actions: NoteAction[]
}

/** How each state reads on a note, where it sorts, and what the reviewer can do with it: resolve an open note, confirm
 *  or reject a fix, reopen a resolved one. */
export const DESIGN_NOTE_STATES: Record<DesignNoteStateEnum, NoteState> = {
  [DesignNoteStateEnum.ADDRESSED]: {
    label: 'Fixed, to confirm',
    heading: 'To confirm',
    intent: 'primary',
    order: 0,
    isDim: false,
    dot: 'brand',
    folds: false,
    actions: [
      { label: 'Confirm fixed', next: DesignNoteStateEnum.RESOLVED, variant: 'soft' },
      { label: 'Not fixed', next: DesignNoteStateEnum.OPEN, variant: 'subtle' },
    ],
  },
  [DesignNoteStateEnum.OPEN]: {
    label: 'Open',
    heading: 'Open',
    intent: 'warning',
    order: 1,
    isDim: false,
    dot: 'warning',
    folds: false,
    actions: [{ label: 'Resolve', next: DesignNoteStateEnum.RESOLVED, variant: 'subtle' }],
  },
  [DesignNoteStateEnum.RESOLVED]: {
    label: 'Resolved',
    heading: 'Resolved',
    intent: 'success',
    order: 2,
    isDim: true,
    dot: 'ink.faint',
    folds: true,
    actions: [{ label: 'Reopen', next: DesignNoteStateEnum.OPEN, variant: 'subtle' }],
  },
}

/** Fixed notes waiting to be confirmed, then open ones, then resolved, each oldest first. */
export function sortDesignNotes(notes: readonly DesignNote[]): DesignNote[] {
  return [...notes].sort((a, b) => DESIGN_NOTE_STATES[a.state].order - DESIGN_NOTE_STATES[b.state].order)
}

export interface DesignNoteGroup<T = DesignNote> {
  state: DesignNoteStateEnum
  heading: string
  notes: T[]
}

/** The notes by state, in the order they need looking at, leaving out states with none: design notes and review
 *  comments alike. */
export function groupDesignNotes<T extends Pick<DesignNote, 'state'>>(notes: readonly T[]): DesignNoteGroup<T>[] {
  return (Object.keys(DESIGN_NOTE_STATES) as DesignNoteStateEnum[])
    .sort((a, b) => DESIGN_NOTE_STATES[a].order - DESIGN_NOTE_STATES[b].order)
    .map((state) => ({
      state,
      heading: DESIGN_NOTE_STATES[state].heading,
      notes: notes.filter((note) => note.state === state),
    }))
    .filter((group) => group.notes.length > 0)
}

/** Notes still open: not fixed yet, so the ones to pass to the teammate. */
export function openNotes<T extends Pick<DesignNote, 'state'>>(notes: readonly T[]): T[] {
  return notes.filter((note) => note.state === DesignNoteStateEnum.OPEN)
}

/** Notes not yet resolved. */
export function unresolvedNotes<T extends Pick<DesignNote, 'state'>>(notes: readonly T[]): T[] {
  return notes.filter((note) => note.state !== DesignNoteStateEnum.RESOLVED)
}
