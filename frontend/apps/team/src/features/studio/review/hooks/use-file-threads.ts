import { createElement, useMemo } from 'react'
import type { TaskPrFile } from '@blacksmith/api'
import type { DiffThreads } from '@blacksmith/common'
import { CodeNoteThread } from '../components/code-review/code-note-thread'
import { codeNoteSpot, placeCodeNotes } from '../utils/place-code-notes'
import type { CodeComments } from '../../code/hooks/use-code-comments'
import type { CodeReview } from './use-code-review'

/** A file's current review comments, as the threads its diff draws under their lines; null with none, so a file without
 *  comments keeps its diff as it was. Read again only when the comments change, not while one is being saved. */
export function useFileThreads(
  file: TaskPrFile,
  review: CodeReview | null,
  chat: CodeComments | null,
): DiffThreads | null {
  const notes = review?.notes
  const move = review?.move
  return useMemo(() => {
    if (!notes || !move) return null
    const placed = placeCodeNotes(file, notes)
    if (!placed) return null
    return {
      lines: placed.lines,
      render: (side, line) => {
        const here = placed.bySpot[codeNoteSpot(side, line)]
        return here ? createElement(CodeNoteThread, { notes: here, move, chat }) : null
      },
    }
  }, [file, notes, move, chat])
}
