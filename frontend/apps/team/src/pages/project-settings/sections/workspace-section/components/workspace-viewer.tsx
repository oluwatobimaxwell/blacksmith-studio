import { Flex, SettingsSectionPage, Text } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { useAppWorkspaces } from '@blacksmith/common/hooks'
import { workspaceLabel as labelFor } from '@blacksmith/common/utils'
import { WORKSPACE_DESCRIPTION } from '../utils/copy'

interface WorkspaceViewerProps {
  project: Project
}

/** Non-owner-facing Workspace section. Shows the owning workspace
 *  label when the viewer happens to share it (e.g. they're enrolled
 *  in the same team org), and falls back to a generic "managed by
 *  the owner" line otherwise. */
export function WorkspaceViewer({ project }: WorkspaceViewerProps) {
  const { workspaces, isLoading } = useAppWorkspaces()
  const workspaceLabel = labelFor(project.organization ?? '', isLoading ? null : workspaces)

  return (
    <SettingsSectionPage title="Workspace" description={WORKSPACE_DESCRIPTION}>
      <Flex direction="column" gap="lg">
        <Flex direction="column" gap="xs">
          <Text variant="eyebrow">Owning workspace</Text>
          <Text fontSize="14px" color="ink">
            {workspaceLabel}
          </Text>
        </Flex>
      </Flex>
    </SettingsSectionPage>
  )
}
