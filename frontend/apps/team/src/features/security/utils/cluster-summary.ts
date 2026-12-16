import pluralize from 'pluralize'
import type { RadarCluster } from './radar-clusters'
import { SEVERITY_LOOK } from './severity-look'

/** A cluster in words: `package-lock.json: 3 threats here, the worst critical`. */
export function clusterSummary(cluster: Pick<RadarCluster, 'label' | 'threats'>): string {
  const worst = SEVERITY_LOOK[cluster.threats.worst!].label.toLowerCase()
  return `${cluster.label}: ${pluralize('threat', cluster.threats.count, true)} here, the worst ${worst}`
}
