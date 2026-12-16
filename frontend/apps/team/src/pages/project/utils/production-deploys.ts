import type { ProjectDashboard } from '@blacksmith/api'
import { deliveryMetrics, type DeliveryMetric } from '@blacksmith/common/environments'

/** How production deployed over the window, by the environment its deploys go to, against the window before. */
export interface ProductionDeploys {
  environment: string
  metrics: DeliveryMetric[]
}

/** Production's deploy metrics, worded as every environment's are; null while the project has no production. */
export function productionDeploys(
  current: ProjectDashboard,
  previous: ProjectDashboard | undefined,
): ProductionDeploys | null {
  if (!current.deploys) return null
  return {
    environment: current.deploys.environment,
    metrics: deliveryMetrics(current.deploys.figures, previous?.deploys?.figures, 'in this period'),
  }
}
