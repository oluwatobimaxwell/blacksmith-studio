import { useMemo } from 'react'
import type { CodeNote } from '@blacksmith/api'
import { useCodeCommentsContext } from '../../code/components/code-comments/code-comments-context'
import { useOpenCode } from '../../code/components/code-comments/open-code-context'
import { useCodeReviewContext } from '../components/code-review/code-review-context'
import { codeNoteHandlers } from '../utils/code-note-handlers'
import { diffLinesOf, isCurrentCodeNote } from '../utils/place-code-notes'
import { groupDesignNotes, openNotes } from '../../design/utils/design-note-states'
import { tallyDesignNotes } from '../../design/utils/design-note-tally'
import { type StudioBranch } from '../../utils/studio-branch'
import { useStudioCode } from '../../code/hooks/use-studio-code'

/** The review comments in the panel beside the change: grouped by what they need, each opening its lines, and the
 *  open ones going to the teammate's chat where the reader chats. Comments are written on the lines themselves. */
export function useCodeReviewPanel(work: StudioBranch) {
  const review = useCodeReviewContext()
  const chat = useCodeCommentsContext()
  const openCode = useOpenCode()
  const { files } = useStudioCode(work)
  const notes = useMemo(() => review?.notes ?? [], [review?.notes])
  const open = openNotes(notes)
  // Each file's patch read once, for every comment on it.
  const outdated = useMemo(() => {
    const lines = new Map(files.map((file) => [file.path, diffLinesOf(file)]))
    return new Set(notes.filter((note) => !isCurrentCodeNote(note, lines.get(note.path))).map((note) => note.id))
  }, [notes, files])

  return {
    groups: groupDesignNotes(notes),
    total: notes.length,
    tally: tallyDesignNotes(notes),
    /** What one comment can do here: be moved on, passed on, and open its lines. */
    cardOf: (note: CodeNote) => ({
      ...(review ? codeNoteHandlers(note, review, chat) : {}),
      onShow: openCode ? () => openCode(note.path, note.start_line) : undefined,
      isOutdated: outdated.has(note.id),
    }),
    toChat: chat && {
      teammateName: chat.teammate.name,
      openCount: open.length,
      sendOpen: () => chat.attachNotes(open.map((note) => note.id)),
    },
  }
}

export type CodeReviewPanelState = ReturnType<typeof useCodeReviewPanel>
