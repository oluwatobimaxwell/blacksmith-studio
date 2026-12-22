import type { ReactNode } from 'react'
import { HStack } from '@chakra-ui/react'
import { ARTIFACT_WORDS, DocsActions, useDocUploads } from '@blacksmith/common/docs-screen'
import { FilterMenu } from '@blacksmith/common/filter-menu'
import { ShellPageHead } from '@blacksmith/common/shell-page'
import { useCurrentProject } from '@/shared/hooks'
import { useArtifactTabs, useDocsListPage, useNewArtifact } from '../hooks'
import { ARTIFACT_TYPE_OPTIONS } from '../utils'

/** The Artifacts page's head: its title, then every artifact or the unread ones as tabs, with the type filter, the
 *  screen's view toggle and a new artifact, made at once and opened, or uploaded, on their row. */
export function ArtifactsHead({ actions }: { actions: ReactNode }) {
  const { projectId } = useCurrentProject()
  const artifact = useNewArtifact()
  const uploads = useDocUploads(projectId)
  const tabs = useArtifactTabs()
  const { type, setType } = useDocsListPage()
  return (
    <ShellPageHead
      title={ARTIFACT_WORDS.Docs}
      actions={
        <HStack spacing="xs">
          <FilterMenu label="Type" options={ARTIFACT_TYPE_OPTIONS} value={type} onChange={setType} isOnPage />
          {actions}
          <DocsActions
            onNew={() => artifact.create()}
            writeChoices={artifact.choices}
            onUpload={uploads.add}
            isUploading={uploads.isUploading}
            variant="primary"
            size="sm"
          />
        </HStack>
      }
      tabs={tabs.tabs}
      activeTab={tabs.active}
    />
  )
}
