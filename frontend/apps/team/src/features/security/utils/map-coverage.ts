import pluralize from 'pluralize'
import type { ProjectMap } from '@blacksmith/api'

/** How much of the project the map covers, in a line: `1,840 files · 5 folders · 2 environments · 3 smaller folders
 *  not drawn`. */
export function mapCoverage(map: ProjectMap | undefined): string {
  const areas = map?.areas?.length ?? 0
  if (!areas) return 'Drawn from where threats were found'
  const environments = map?.environments?.length ?? 0
  const parts = [`${(map?.files ?? 0).toLocaleString()} files`, pluralize('folder', areas, true)]
  if (environments) parts.push(pluralize('environment', environments, true))
  if (map?.more_areas) parts.push(`${pluralize('smaller folder', map.more_areas, true)} not drawn`)
  return parts.join(' · ')
}
