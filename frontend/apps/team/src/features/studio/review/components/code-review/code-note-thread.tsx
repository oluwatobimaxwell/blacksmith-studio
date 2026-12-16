import type { CodeNote, DesignNoteStateEnum } from '@blacksmith/api'
import { Flex, useLayerStyle } from '@blacksmith/ui-kit'
import type { CodeComments } from '../../../code/hooks/use-code-comments'
import { codeNoteHandlers } from '../../utils/code-note-handlers'
import { CodeNoteCard } from './code-note-card'

interface Props {
  notes: readonly CodeNote[]
  move: (noteId: string, next: DesignNoteStateEnum) => void
  chat: CodeComments | null
}

/** The review comments left on a line, under it in the diff. */
export function CodeNoteThread({ notes, move, chat }: Props) {
  const notesStyle = useLayerStyle('diffNotes')
  return (
    <Flex
      direction="column"
      gap="xs"
      px="md"
      py="sm"
      bg="surface.paper"
      borderLeftWidth="3px"
      borderColor="brand"
      sx={notesStyle}
    >
      {notes.map((note) => (
        <CodeNoteCard key={note.id} note={note} {...codeNoteHandlers(note, { move }, chat)} />
      ))}
    </Flex>
  )
}
