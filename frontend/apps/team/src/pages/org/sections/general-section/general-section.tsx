import { SettingsSectionPage } from '@blacksmith/ui-kit'
import { useOrganization } from '@/api/hooks/organizations'
import { useOrgContext } from '../../components/org-context'
import { GeneralCards } from './components/general-cards'
import { GENERAL_DESCRIPTION } from './utils/copy'

/** The workspace's name, billing contact and onboarding, from its full record, which its managers may read. */
export default function GeneralSection() {
  const { workspaceId } = useOrgContext()
  const organization = useOrganization(workspaceId).data

  if (!organization) {
    return (
      <SettingsSectionPage title="General" description={GENERAL_DESCRIPTION} isLoading>
        {null}
      </SettingsSectionPage>
    )
  }
  return <GeneralCards organization={organization} />
}
