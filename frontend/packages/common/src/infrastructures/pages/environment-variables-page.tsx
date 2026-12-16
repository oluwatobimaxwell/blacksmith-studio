import { Alert, PAGE_SIZE_MAX_W, SettingsSectionPage } from '@blacksmith/ui-kit'
import { VariableSetActions } from '../../environments/tabs/variable-set/components/variable-set-actions'
import { VariableSetCard } from '../../environments/tabs/variable-set/components/variable-set-card'
import { VariableSetDialogs } from '../../environments/tabs/variable-set/components/variable-set-dialogs'
import { EnvironmentMissing } from '../components/environment-missing'
import { EnvironmentRedeployBanner } from '../components/environment-redeploy-banner'
import { useEnvironmentVariables } from '../hooks/use-environment-variables'

/** An environment's Variables: what the services it deploys read on its servers, its own over the shared ones. */
export default function EnvironmentVariablesPage() {
  const page = useEnvironmentVariables()
  if (page.isMissing) {
    return <EnvironmentMissing />
  }
  return (
    <SettingsSectionPage
      title="Variables"
      description={page.name}
      contentMaxW={PAGE_SIZE_MAX_W.lg}
      isLoading={page.isSectionLoading}
      actions={<VariableSetActions set={page} />}
    >
      <EnvironmentRedeployBanner redeploy={page.redeploy} />
      {page.loadError && <Alert intent="warning">{page.loadError}</Alert>}
      <VariableSetCard set={page} editsShared />
      <VariableSetDialogs set={page} />
    </SettingsSectionPage>
  )
}
