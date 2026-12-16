import { ARTIFACT_WORDS, DocsActions, useDocUploads } from '@blacksmith/common/docs-screen'
import { DocsSidebarLists, DocsViewItems } from '@/features/docs'
import { InnerSidebarSection, StudioInnerSidebar } from '@/shared/components/studio-frame'
import { useCurrentProject } from '@/shared/hooks'
import { useNewArtifact, type useDocsSidebar } from '../hooks'

type Props = Omit<ReturnType<typeof useDocsSidebar>, 'isEmpty'>

/** The Docs page's own list: every doc or the unread ones at the top, then each doc by group, and a new one, made at
 *  once and opened, or uploaded, from its head. Each doc drags onto the studio panel, to ask the PM about it. */
export function DocsSidebar({ views, groups, hrefOf }: Props) {
  const { projectId } = useCurrentProject()
  const artifact = useNewArtifact()
  const uploads = useDocUploads(projectId)
  return (
    <StudioInnerSidebar
      title={ARTIFACT_WORDS.Docs}
      action={
        <DocsActions
          onNew={() => artifact.create()}
          writeChoices={artifact.choices}
          onUpload={uploads.add}
          isUploading={uploads.isUploading}
          label="New"
        />
      }
    >
      <InnerSidebarSection>
        <DocsViewItems views={views} />
      </InnerSidebarSection>
      <DocsSidebarLists groups={groups} hrefOf={hrefOf} />
    </StudioInnerSidebar>
  )
}
