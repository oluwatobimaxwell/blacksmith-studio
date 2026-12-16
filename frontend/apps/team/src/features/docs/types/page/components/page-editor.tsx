import { Box } from '@chakra-ui/react'
import { ArtifactCommentsPanel, CommentsToggle } from '../../../comments'
import { ArtifactAgentFrame } from '../../../components/artifact-agent-frame'
import { ArtifactAutosave } from '../../../components/artifact-autosave'
import { InArtifactBar } from '../../../components/in-artifact-bar'
import type { ArtifactViewProps } from '../../../utils/artifact-views'
import { PAGE_DRAFT } from '../../../utils/page-draft'
import { PAGE_AUTOSAVE_DELAY_MS } from '../utils/page-autosave-delay'
import { usePageEditor } from '../hooks/use-page-editor'
import { PageBody } from './page-body'
import { PageDock } from './page-dock'

/** A page, made where it is read: the page running, on the screen picked, or its HTML, under its floating bar; its
 *  comments as pins on the page and in the Comments panel, opened from the title bar; the agent at work on it framed
 *  round it, the preview following it. */
export function PageEditor({ doc, onAskAgent }: ArtifactViewProps) {
  const page = usePageEditor(doc, onAskAgent)
  return (
    <Box flex={1} minH={0} display="flex">
      <ArtifactAutosave doc={doc} codec={PAGE_DRAFT} delayMs={PAGE_AUTOSAVE_DELAY_MS} />
      <Box position="relative" flex={1} minW={0} display="flex" flexDirection="column">
        <PageBody page={page} />
        {page.worker.isWorking && (
          <ArtifactAgentFrame noun="page" isWaiting={page.worker.isWaiting} onStop={page.worker.stop} />
        )}
        <PageDock page={page} />
        <InArtifactBar>
          <CommentsToggle comments={page.comments.comments} />
        </InArtifactBar>
      </Box>
      <ArtifactCommentsPanel comments={page.comments.comments} />
    </Box>
  )
}
