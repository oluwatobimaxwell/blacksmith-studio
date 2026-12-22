import { VStack } from '@chakra-ui/react'
import { PAGE_SIZE_MAX_W, SettingsSaveBar, SideTabs, Skeleton } from '@blacksmith/ui-kit'
import { ComposeFilePicker } from '../../environments/setup/components/compose-file-picker'
import { EnvironmentRedeployBanner } from '../components/environment-redeploy-banner'
import { EnvironmentDangerZone } from '../components/environment-danger-zone'
import { EnvironmentIdentity } from '../components/environment-identity'
import { EnvironmentGeneralForm } from '../components/environment-general-form'
import { EnvironmentOverridesForm } from '../components/environment-overrides-form'
import { EnvironmentMissing } from '../components/environment-missing'
import { useEnvironmentSettings } from '../hooks/use-environment-settings'
import { ENVIRONMENT_SETTINGS_TABS } from '../utils/environment-settings-tabs'
import { EnvironmentSectionPage } from '../components/environment-section-page'

/** An environment's Settings, a section each down the left: its name, branch and type, how it is configured, and
 *  removing it, each saved on its own. */
export default function EnvironmentSettingsPage() {
  const page = useEnvironmentSettings()
  if (page.isMissing) {
    return <EnvironmentMissing />
  }
  return (
    <EnvironmentSectionPage title="Settings" description={page.environment?.name} contentMaxW={PAGE_SIZE_MAX_W.lg}>
      {page.isLoading || !page.environment ? (
        <Skeleton h="160px" borderRadius="lg" />
      ) : (
        <>
          <EnvironmentRedeployBanner redeploy={page.redeploy} />
          <SideTabs
            tabs={ENVIRONMENT_SETTINGS_TABS}
            value={page.tab}
            onChange={page.setTab}
            ariaLabel="Environment settings"
          >
            {page.tab === 'general' && (
              <VStack align="stretch" spacing="xl">
                <EnvironmentIdentity environment={page.environment} />
                <EnvironmentGeneralForm general={page.general} />
              </VStack>
            )}
            {page.tab === 'configuration' && (
              <>
                <EnvironmentOverridesForm overrides={page.overrides} />
                <ComposeFilePicker
                  projectId={page.projectId}
                  branch={page.overrides.branch}
                  picker={page.overrides.picker}
                />
              </>
            )}
            {page.tab === 'danger' && <EnvironmentDangerZone name={page.environment.name} removing={page.removing} />}
            {page.saving && (
              <SettingsSaveBar
                isFloating
                isDirty={page.saving.isDirty}
                isValid={page.saving.isValid}
                isSubmitting={page.saving.isSaving}
                onSave={() => page.saving?.submit()}
                onDiscard={page.saving.discard}
              />
            )}
          </SideTabs>
        </>
      )}
    </EnvironmentSectionPage>
  )
}
