import type { Organization } from '@blacksmith/api'
import { Flex, SettingsCard, SettingsSaveBar, SettingsSectionPage } from '@blacksmith/ui-kit'
import { IdentityForm, IdentityMetadata, useOrgGeneralForm } from '@blacksmith/common'
import { GENERAL_DESCRIPTION } from '../utils/copy'
import { ArchiveWorkspaceCard } from './archive-workspace-card'

interface GeneralCardsProps {
  organization: Organization
  /** Archiving the workspace, last on the page, for whoever may. */
  archive: { canArchive: boolean; onArchived: () => void }
}

/** General as cards: the workspace's name and billing email, and what it is, with what changed saved together from
 *  the bar at the foot; then archiving the workspace, apart at the end. */
export function GeneralCards({ organization, archive }: GeneralCardsProps) {
  const form = useOrgGeneralForm({ organization })

  return (
    <SettingsSectionPage title="General" description={GENERAL_DESCRIPTION}>
      <Flex direction="column" gap="lg">
        <SettingsCard title="Workspace">
          <IdentityForm form={form} />
        </SettingsCard>
        <SettingsCard title="About">
          <IdentityMetadata organization={organization} />
        </SettingsCard>
        {archive.canArchive && (
          <ArchiveWorkspaceCard
            workspaceId={organization.id}
            name={organization.name}
            onArchived={archive.onArchived}
          />
        )}
      </Flex>
      <SettingsSaveBar
        isFloating
        isDirty={form.isDirty}
        isValid={form.isValid}
        isSubmitting={form.isSubmitting}
        onSave={form.submit}
        onDiscard={form.discard}
      />
    </SettingsSectionPage>
  )
}
