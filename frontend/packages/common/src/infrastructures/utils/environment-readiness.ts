import type { DeploySetup, DeployTarget } from '@blacksmith/api'
import type { ChecklistItem } from '../../checklist'
import { nodeOf } from '../../environments/utils/deploy-targets'
import { deployChecklist } from '../../environments/utils/setup-readiness'

/** What an environment needs before its first deploy, each met or not: its servers, one online and open to the web. */
export function environmentReadiness(
  environment: Pick<DeployTarget, 'infrastructure'>,
  setup: Pick<DeploySetup, 'infrastructures'> | undefined,
): ChecklistItem[] {
  const infrastructure = setup?.infrastructures.find((each) => each.id === environment.infrastructure) ?? null
  return deployChecklist(nodeOf(infrastructure), 'Add a server on its Servers page.')
}
