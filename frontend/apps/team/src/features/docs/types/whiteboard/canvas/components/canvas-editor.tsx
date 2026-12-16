import { Box } from '@chakra-ui/react'
import { Whiteboard } from '@blacksmith/whiteboard'
import { ArtifactCommentsPanel, CommentsToggle } from '../../../../comments'
import { ArtifactAutosave } from '../../../../components/artifact-autosave'
import { ArtifactDetails } from '../../../../components/artifact-details'
import { InArtifactBar } from '../../../../components/in-artifact-bar'
import type { ArtifactViewProps } from '../../../../utils/artifact-views'
import { BoardCommentLayer } from '../../comments/components/board-comment-layer'
import { WhiteboardEmpty } from '../../components/whiteboard-empty'
import { useCanvasEditor } from '../hooks/use-canvas-editor'
import { CANVAS_DRAFT } from '../utils/canvas-draft'
import { BoardBarEnd } from '../../components/board-bar-end'

/** A whiteboard in our own format, drawn where it is read: the board filling the view with its own bar, commenting
 *  and asking the agent at the bar's end; its comments as pins on the board and in the Comments panel. */
export function CanvasEditor({ doc, onAskAgent }: ArtifactViewProps) {
  const editor = useCanvasEditor(doc, onAskAgent)
  return (
    <Box flex={1} minH={0} display="flex">
      <ArtifactAutosave doc={doc} codec={CANVAS_DRAFT} />
      <Box position="relative" flex={1} minW={0}>
        <Box position="absolute" inset={0}>
          <Whiteboard
            board={editor.draft.board}
            onChange={editor.onBoardChange}
            view={editor.view}
            onViewChange={editor.onViewChange}
            files={editor.files}
            onReady={editor.setHandle}
            agent={editor.agent}
            onStopAgent={editor.stopAgent}
            barEnd={<BoardBarEnd comments={editor.comments} ask={editor.ask} />}
          />
        </Box>
        <BoardCommentLayer board={editor.comments} handle={editor.handle} />
        {!editor.draft.board.order.length && !editor.agent && <WhiteboardEmpty tip={editor.tip} />}
        <InArtifactBar>
          <CommentsToggle comments={editor.comments.comments} />
          <ArtifactDetails draft={editor.draft} change={editor.change} placement="bottom-end" />
        </InArtifactBar>
      </Box>
      <ArtifactCommentsPanel comments={editor.comments.comments} />
    </Box>
  )
}
