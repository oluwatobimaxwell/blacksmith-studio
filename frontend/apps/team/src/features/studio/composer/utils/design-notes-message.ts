import type { DesignNote } from '@blacksmith/api'
import { designNoteWhere } from '../../design/utils/design-note-where'
import { noteRef } from './note-ref'
import { quoteLines } from './quote-lines'

function noteBlock(note: DesignNote): string {
  const facts = [designNoteWhere(note), note.picture_url && 'picture attached'].filter(Boolean)
  return [
    `**Design note ${noteRef(note)}**${facts.length ? ` · ${facts.join(' · ')}` : ''}`,
    ...quoteLines(note.text),
  ].join('\n')
}

/**
 * A message passing design notes to the teammate: the `/design-notes` skill, which fixes them and marks each one,
 * then each note by its ref with where it was seen, then what the developer wrote. A message that already starts
 * with a command keeps it, and the notes follow.
 */
export function designNotesMessage(notes: readonly DesignNote[], text: string): string {
  const said = text.trim()
  if (!notes.length) return said
  const block = notes.map(noteBlock).join('\n\n')
  return said.startsWith('/') ? `${said}\n\n${block}` : ['/design-notes', block, said].filter(Boolean).join('\n\n')
}
