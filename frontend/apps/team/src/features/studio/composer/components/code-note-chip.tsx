import type { CodeNote } from '@blacksmith/api'
import { AttachmentCard } from '@blacksmith/ui-kit'
import { lineRangeLabel } from '../utils/code-references'
import { noteRef } from '../utils/note-ref'
import { splitPath } from '../../utils/split-path'
import { CodePathMark } from '../../code/components/code-comments/code-path-mark'

interface Props {
  note: CodeNote
  onRemove: () => void
}

/** A review comment waiting to go with the next message: the start of what it says, its state, and its file and
 *  lines. */
export function CodeNoteChip({ note, onRemove }: Props) {
  return (
    <AttachmentCard
      mark={<CodePathMark path={note.path} isFolder={false} />}
      title={note.text}
      meta={`${splitPath(note.path).name} ${lineRangeLabel(note.start_line, note.end_line)}`}
      tooltip={note.text}
      onRemove={onRemove}
      removeLabel={`Remove review comment ${noteRef(note)}`}
    />
  )
}
