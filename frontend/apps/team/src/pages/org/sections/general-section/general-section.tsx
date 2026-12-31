import { SettingsSectionPage } from '@blacksmith/ui-kit'
import { useOrganization } from '@/api/hooks/organizations'
import { useOrgContext } from '../../components/org-context'
import { GeneralCards } from './components/general-cards'
import { useWorkspaceArchive } from './hooks/use-workspace-archive'
import { GENERAL_DESCRIPTION } from './utils/copy'

/** The workspace's name, billing contact and what it is, from its full record, which its managers may read; and, last,
 *  archiving it, for its owner. */
export default function GeneralSection() {
  const { workspaceId } = useOrgContext()
  const organization = useOrganization(workspaceId).data
  const archive = useWorkspaceArchive(workspaceId)

  if (!organization) {
    return (
      <SettingsSectionPage title="General" description={GENERAL_DESCRIPTION} isLoading>
        {null}
      </SettingsSectionPage>
    )
  }
  return <GeneralCards organization={organization} archive={archive} />
}
