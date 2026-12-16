import type { Deployment, DeploySetup, DeployTarget } from '@blacksmith/api'
import type { RuntimeSource } from '../../environments/tabs/deployment/hooks/use-runtime-view'

const NONE: never[] = []

/** What a running deploy of an environment shows besides its server: its web services' own addresses, the ports set
 *  for them, its own or the project's, and whether a terminal opens. */
export function environmentRuntimeSource(
  environment: Pick<DeployTarget, 'overrides'> | null,
  setup: Pick<DeploySetup, 'web_services'> | undefined,
  deployment: Pick<Deployment, 'addresses'> | null | undefined,
  canManage: boolean,
): RuntimeSource {
  return {
    addresses: deployment?.addresses ?? NONE,
    webServices: environment?.overrides.web_services ?? setup?.web_services ?? NONE,
    canManage,
  }
}
