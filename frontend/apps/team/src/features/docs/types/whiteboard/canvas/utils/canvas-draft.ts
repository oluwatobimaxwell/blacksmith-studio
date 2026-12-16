import { isEqual } from 'lodash-es'
import { DocumentFormatEnum, type ProjectDocument } from '@blacksmith/api'
import { EMPTY_BOARD, rebasedBoard, type BoardDocument } from '@blacksmith/whiteboard'
import type { ArtifactDraftCodec } from '../../../../utils/artifact-draft'

/** What is edited of a whiteboard in our own format: its title and summary, and its board. */
export interface CanvasDraft {
  title: string
  summary: string
  board: BoardDocument
}

const EMPTY_DRAFT: CanvasDraft = { title: '', summary: '', board: EMPTY_BOARD }

function draftOf(doc: ProjectDocument | undefined): CanvasDraft {
  if (!doc) return EMPTY_DRAFT
  const { board } = (doc.content ?? {}) as { board?: BoardDocument }
  return { title: doc.title, summary: doc.summary ?? '', board: board ?? EMPTY_BOARD }
}

/** Boards compared deeply, stopping at the first difference: an edited board is a new object each time. */
const sameDraft = (a: CanvasDraft, b: CanvasDraft) =>
  a.title === b.title && a.summary === b.summary && isEqual(a.board, b.board)

/** A draft in this shape: one an older editor left in the browser has no board. */
const fitsDraft = (draft: unknown) => typeof (draft as Partial<CanvasDraft>)?.board === 'object'

/** Unsaved changes laid over a newer board, as the agent's: each field the person changed keeps their version, and
 *  the boards merge element by element. */
const rebaseDraft = (draft: CanvasDraft, base: CanvasDraft, server: CanvasDraft): CanvasDraft => ({
  title: draft.title === base.title ? server.title : draft.title,
  summary: draft.summary === base.summary ? server.summary : draft.summary,
  board: rebasedBoard(draft.board, base.board, server.board),
})

/** The server reads a board's text from its elements, so only the board is sent. */
export const CANVAS_DRAFT: ArtifactDraftCodec<CanvasDraft> = {
  format: DocumentFormatEnum.WHITEBOARD,
  empty: EMPTY_DRAFT,
  of: draftOf,
  same: sameDraft,
  fits: fitsDraft,
  rebase: rebaseDraft,
  toSave: ({ title, summary, board }) => ({ title, summary, content: { board } }),
}
