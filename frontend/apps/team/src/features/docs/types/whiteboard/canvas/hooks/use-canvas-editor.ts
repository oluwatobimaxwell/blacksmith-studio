import { useCallback, useMemo, useState } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import type { BoardDocument, BoardHandle, Viewport } from '@blacksmith/whiteboard'
import { boardViewActions } from '@/stores'
import { useArtifactAgent } from '../../../../hooks/use-artifact-agent'
import { useArtifactDraft } from '../../../../hooks/use-artifact-draft'
import { useOfferDetailsEdit } from '../../../../hooks/use-offer-details-edit'
import { useAgentOnBoard } from './use-agent-on-board'
import { useAskAgentBox } from '../../../../hooks/use-ask-agent-box'
import { useBoardComments } from '../../comments/hooks/use-board-comments'
import { useBoardUpload } from '../../hooks/use-board-upload'
import { useWhiteboardTip } from '../../hooks/use-whiteboard-tip'
import { CANVAS_DRAFT } from '../utils/canvas-draft'

/** A whiteboard in our own format, drawn in place: its board as a draft that saves itself a moment after the last
 *  change, opening where it was left, its pictures going straight to the bucket, its comments on the board's handle,
 *  asking the agent for a change, having it start an empty board, and showing it at work with a way to stop it; its title and summary offered to the Details panel. */
export function useCanvasEditor(doc: ProjectDocument, onAskAgent?: (request: string) => void) {
  const { draft, change } = useArtifactDraft(doc, CANVAS_DRAFT)
  useOfferDetailsEdit(draft, change)
  const [handle, setHandle] = useState<BoardHandle | null>(null)
  const upload = useBoardUpload(doc)
  const artifactAgent = useArtifactAgent(doc)
  return {
    draft,
    change,
    handle,
    setHandle,
    files: useMemo(() => ({ links: doc.content_files, upload }), [doc.content_files, upload]),
    onBoardChange: useCallback((board: BoardDocument) => change({ board }), [change]),
    view: useMemo(() => boardViewActions.of(doc.id), [doc.id]),
    onViewChange: useCallback((view: Viewport) => boardViewActions.keep(doc.id, view), [doc.id]),
    ask: useAskAgentBox(onAskAgent),
    comments: useBoardComments(doc, handle, onAskAgent),
    tip: useWhiteboardTip(onAskAgent),
    agent: useAgentOnBoard(doc, artifactAgent.isWorking, artifactAgent.isWaiting),
    stopAgent: artifactAgent.stop,
  }
}

export type CanvasEditorState = ReturnType<typeof useCanvasEditor>
