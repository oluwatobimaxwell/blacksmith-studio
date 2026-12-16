import type { Organization } from '@blacksmith/api'
import { Flex, SettingsCard, SettingsSaveBar, SettingsSectionPage } from '@blacksmith/ui-kit'
import { IdentityForm, IdentityMetadata, useOrgGeneralForm } from '@blacksmith/common'
import { GENERAL_DESCRIPTION } from '../utils/copy'

/** General as cards: the workspace's name and billing email, and what it is, with what changed saved together from
 *  the bar at the foot. */
export function GeneralCards({ organization }: { organization: Organization }) {
  const form = useOrgGeneralForm({ organization })

  return (
    <SettingsSectionPage
      title="General"
      description={GENERAL_DESCRIPTION}
      footer={
        <SettingsSaveBar
          isDirty={form.isDirty}
          isValid={form.isValid}
          isSubmitting={form.isSubmitting}
          onSave={form.submit}
          onDiscard={form.discard}
        />
      }
    >
      <Flex direction="column" gap="lg">
        <SettingsCard
          title="Workspace"
          description="How the workspace is named across the app and in invite emails, and where its invoices go."
        >
          <IdentityForm form={form} />
        </SettingsCard>
        <SettingsCard title="About" description="Set when the workspace was made.">
          <IdentityMetadata organization={organization} />
        </SettingsCard>
      </Flex>
    </SettingsSectionPage>
  )
}
