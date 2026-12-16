import type { WordsLook } from '../../registry/element-definition'
import { colourOf } from '../shared/board-colours'
import type { NoteElement } from './note-element'

/** The colour a note is when it names none. */
export const NOTE_COLOUR = 'yellow'

/** A note's colour, and its words in that colour's ink. */
export const noteColour = (note: NoteElement) => colourOf(note.color ?? NOTE_COLOUR, note.tint)

export const noteLook = (note: NoteElement): WordsLook => ({ ink: noteColour(note).ink })
