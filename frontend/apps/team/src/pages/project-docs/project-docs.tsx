import { DocsScreen } from '@blacksmith/common/docs-screen'
import { SHELL_PAGE_SIZE } from '@blacksmith/common/shell-page'
import { AGENT_CHAT, StudioPanel } from '@/features/studio-panel'
import { ArtifactsHead } from './components'
import { useDocsListPage, useNewArtifact } from './hooks'

/** Every artifact, or only the unread ones, under the page's head that also starts a new one; with none yet, the
 *  first made at once and opened to be written, or uploaded. Beside them, the studio panel: the agent's chat. */
export default function ProjectDocsPage() {
  const { onlyUnread } = useDocsListPage()
  const artifact = useNewArtifact()
  return (
    <StudioPanel kind={AGENT_CHAT}>
      <DocsScreen
        showHeader={false}
        isEmptyFramed={false}
        showUpcoming={false}
        canUpload
        showNew={false}
        onlyUnread={onlyUnread}
        onNew={() => artifact.create()}
        renderHeader={(actions) => <ArtifactsHead actions={actions} />}
        size={SHELL_PAGE_SIZE}
      />
    </StudioPanel>
  )
}
