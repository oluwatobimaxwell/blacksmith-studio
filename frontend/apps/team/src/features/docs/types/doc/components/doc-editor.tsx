import { Box, VStack } from '@chakra-ui/react'
import { BlockEditor, blockEditorFontFamily, CommentMargin, DocMap } from '@blacksmith/ui-kit'
import { ArtifactCommentsPanel, CommentsToggle } from '../../../comments'
import { ArtifactAgentFrame } from '../../../components/artifact-agent-frame'
import { ArtifactAutosave } from '../../../components/artifact-autosave'
import { DocColumn } from '../../../components/doc-column'
import { InArtifactBar } from '../../../components/in-artifact-bar'
import { DocWriteTitle } from '../../../components/doc-write-title'
import type { ArtifactViewProps } from '../../../utils/artifact-views'
import { DOC_DRAFT } from '../../../utils/doc-draft'
import { useDocEditor } from '../hooks/use-doc-editor'
import { DocByline } from './doc-byline'
import { DocDock } from './doc-dock'
import { DocEmpty } from './doc-empty'
import { DocSummaryLine } from './doc-summary-line'

/** The comment margin's distance from the view's right edge: centred in the space right of the reading column, or at
 *  the edge when narrow. */
const COMMENT_MARGIN_RIGHT = 'max(12px, calc(((100% - 760px) / 2 - 268px) / 2))'
/** Room kept on the right for the margin while it has cards, when the view is too narrow to fit it beside the column. */
const COMMENT_MARGIN_ROOM = 'max(0px, calc(1352px - 100%))'

/** A doc, written where it is read: its title, its line, its byline (date and author), and its body in the block
 *  editor (its formatting over the selected text, '/' for blocks), in the reading column; its map of headings at the
 *  left; its comments in the margin, each level with the text it is about, and all of them in the Comments panel,
 *  opened from the title bar; a small bar floating at the foot of the view; and the agent at work on it, round it. */
export function DocEditor({ doc, onAskAgent }: ArtifactViewProps) {
  const editor = useDocEditor(doc, onAskAgent)
  return (
    <Box flex={1} minH={0} display="flex">
      <ArtifactAutosave doc={doc} codec={DOC_DRAFT} />
      <Box ref={editor.comments.viewRef} position="relative" flex={1} minW={0} display="flex" flexDirection="column">
        <Box
          ref={editor.map.scrollRef}
          position="relative"
          flex={1}
          minH={0}
          overflowY="auto"
          pb="96px"
          pr={editor.comments.margin.items.length > 0 ? COMMENT_MARGIN_ROOM : 0}
          pl={{ lg: editor.map.isSidebarShown ? '240px' : 0 }}
        >
          <DocColumn>
            <VStack
              align="stretch"
              spacing="xs"
              mb="lg"
              sx={{ '& textarea': { fontFamily: blockEditorFontFamily(editor.font) } }}
            >
              <DocWriteTitle value={editor.draft.title} onChange={(title) => editor.change({ title })} />
              <DocSummaryLine value={editor.draft.summary} onChange={(summary) => editor.change({ summary })} />
              <DocByline byline={editor.byline} />
            </VStack>
            <Box minH="50vh">
              <BlockEditor editor={editor.editor} font={editor.font} onComment={editor.comments.start} />
              {editor.isEmpty && <DocEmpty starters={editor.starters} />}
            </Box>
          </DocColumn>
          <CommentMargin
            items={editor.comments.margin.items}
            activeKey={editor.comments.margin.activeKey}
            right={COMMENT_MARGIN_RIGHT}
          />
        </Box>
        <InArtifactBar>
          <CommentsToggle comments={editor.comments.comments} />
        </InArtifactBar>
        <DocMap map={editor.map} />
        <DocDock dock={editor.dock} ask={editor.ask} />
        {editor.worker.isWorking && (
          <ArtifactAgentFrame noun="doc" isWaiting={editor.worker.isWaiting} onStop={editor.worker.stop} />
        )}
      </Box>
      <ArtifactCommentsPanel comments={editor.comments.comments} />
    </Box>
  )
}
