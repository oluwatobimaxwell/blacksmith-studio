import { createElement, type ReactElement } from 'react'
import { FileCode2, MapPin } from 'lucide-react'
import type { CodeNote, DesignNote } from '@blacksmith/api'
import { DESIGN_NOTE_STATES } from '../../design/utils/design-note-states'
import { screenWidthIcon } from '@/shared/utils/screen-widths'
import { pagePath } from '../../design/utils/page-path'
import { splitPath } from '../../utils/split-path'
import { lineRangeLabel } from './code-references'

/** A review note not yet resolved, as the composer's issues list shows it: its state, where it is, and what it says. */
export interface ReviewIssue {
  id: string
  dot: string
  /** The file, or the width the page was seen at. */
  icon: ReactElement
  where: string
  text: string
}

/** The ids not added to the message yet. */
export const notYetAdded = (ids: readonly string[], added: ReadonlySet<string>) => ids.filter((id) => !added.has(id))

/** An issue as a row of the list: whether it is in the message yet, and adding it. */
export const issueRowOf =
  (added: ReadonlySet<string>, add: (ids: readonly string[]) => void) => (issue: ReviewIssue) => ({
    ...issue,
    isAdded: added.has(issue.id),
    onAdd: () => add([issue.id]),
  })

export const codeIssueOf = (note: CodeNote): ReviewIssue => ({
  id: note.id,
  dot: DESIGN_NOTE_STATES[note.state].dot,
  icon: createElement(FileCode2, { size: 12, 'aria-hidden': true }),
  where: `${splitPath(note.path).name} ${lineRangeLabel(note.start_line, note.end_line)}`,
  text: note.text,
})

export const designIssueOf = (note: DesignNote): ReviewIssue => ({
  id: note.id,
  dot: DESIGN_NOTE_STATES[note.state].dot,
  icon: screenWidthIcon(note.width) ?? createElement(MapPin, { size: 12, 'aria-hidden': true }),
  where: note.page_url ? pagePath(note.page_url) : '',
  text: note.text,
})
