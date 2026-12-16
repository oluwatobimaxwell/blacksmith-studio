import { useStateParam } from '../../hooks/use-state-param'
import { environmentSettingsTab, type EnvironmentSettingsTab } from '../utils/environment-settings-tabs'
import { useEnvironmentGeneral } from './use-environment-general'
import { useEnvironmentOverrides } from './use-environment-overrides'
import { useOpenEnvironment } from './use-open-environment'
import { useEnvironmentRedeploy } from './use-environment-redeploy'
import { useRemoveEnvironment } from './use-remove-environment'

/** An environment's Settings, a tab each: its name and type, what it does differently from the project, and removing it. */
export function useEnvironmentSettings() {
  const { section, environment, isMissing } = useOpenEnvironment()
  const [tab, setTab] = useStateParam<EnvironmentSettingsTab>('tab', 'general')
  const general = useEnvironmentGeneral(section.projectId, environment)
  const overrides = useEnvironmentOverrides(section.projectId, section.setup, environment)
  const current = environmentSettingsTab(tab)
  return {
    environment,
    projectId: section.projectId,
    /** The tab open, kept in the address. */
    tab: current,
    setTab,
    isMissing,
    isLoading: section.isLoading,
    general,
    overrides,
    /** The form the page's save bar saves: the open tab's, none on the danger zone. */
    saving: current === 'general' ? general : current === 'configuration' ? overrides : null,
    removing: useRemoveEnvironment(section.projectId, environment, section.environments, section.hrefs.section),
    redeploy: useEnvironmentRedeploy(section.projectId, environment, section.hrefs.environment(environment?.id ?? '')),
  }
}
