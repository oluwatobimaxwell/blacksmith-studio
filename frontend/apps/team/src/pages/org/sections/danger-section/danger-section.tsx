import { useNavigate } from 'react-router-dom'
import { SettingsSectionPage } from '@blacksmith/ui-kit'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useOrgContext } from '../../components/org-context'
import { ArchiveWorkspaceCard } from './components/archive-workspace-card'

/** What cannot be undone from the app: archiving the workspace. */
export default function DangerSection() {
  const { organization, workspaceId } = useOrgContext()
  const navigate = useNavigate()
  const p = useBuildPath()

  return (
    <SettingsSectionPage
      title="Danger zone"
      description="Actions on this workspace that cannot be undone from the app."
    >
      <ArchiveWorkspaceCard
        workspaceId={workspaceId}
        name={organization.name}
        onArchived={() => navigate(p.build(Path.Projects))}
      />
    </SettingsSectionPage>
  )
}
