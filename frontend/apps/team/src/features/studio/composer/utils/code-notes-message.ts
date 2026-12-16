import type { CodeNote } from '@blacksmith/api'
import { linesBlock } from './code-references/lines-block'
import { noteRef } from './note-ref'

const noteBlock = (note: CodeNote): string =>
  [
    `**Review comment ${noteRef(note)}**`,
    linesBlock({
      kind: 'lines',
      path: note.path,
      side: note.side,
      start: note.start_line,
      end: note.end_line,
      code: note.quote,
      note: note.text,
    }),
  ].join('\n')

/**
 * A message passing review comments to the teammate: the `/code-notes` skill, which fixes them and marks each one,
 * then each comment by its ref with its lines, then what the developer wrote. A message that already starts with a
 * command keeps it, and the comments follow.
 */
export function codeNotesMessage(notes: readonly CodeNote[], text: string): string {
  const said = text.trim()
  if (!notes.length) return said
  const block = notes.map(noteBlock).join('\n\n')
  return said.startsWith('/') ? `${said}\n\n${block}` : ['/code-notes', block, said].filter(Boolean).join('\n\n')
}
