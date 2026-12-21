import type { ReactNode } from 'react'
import { HStack } from '@chakra-ui/react'
import { ARTIFACT_WORDS, DocsActions, useDocUploads } from '@blacksmith/common/docs-screen'
import { ShellPageHead } from '@/shared/components/shell-page-head'
import { useCurrentProject } from '@/shared/hooks'
import { useArtifactTabs, useNewArtifact } from '../hooks'

/** The Artifacts page's head: its title, the screen's view toggle and a new artifact, made at once and opened, or
 *  uploaded, then every artifact or the unread ones as tabs. */
export function ArtifactsHead({ actions }: { actions: ReactNode }) {
  const { projectId } = useCurrentProject()
  const artifact = useNewArtifact()
  const uploads = useDocUploads(projectId)
  const tabs = useArtifactTabs()
  return (
    <ShellPageHead
      title={ARTIFACT_WORDS.Docs}
      actions={
        <HStack spacing="xs">
          {actions}
          <DocsActions
            onNew={() => artifact.create()}
            writeChoices={artifact.choices}
            onUpload={uploads.add}
            isUploading={uploads.isUploading}
            label="New"
          />
        </HStack>
      }
      tabs={tabs.tabs}
      activeTab={tabs.active}
    />
  )
}
