import type { UnderlineTab } from '@blacksmith/ui-kit'
import type { DeploymentView } from '../hooks/use-deployment-view'

/** The deploy being served: how it runs, what its services print, and how it was built. */
export const DEPLOYMENT_VIEWS: readonly UnderlineTab<DeploymentView>[] = [
  { value: 'runtime', label: 'Runtime' },
  { value: 'logs', label: 'Logs' },
  { value: 'build', label: 'Build log' },
]
