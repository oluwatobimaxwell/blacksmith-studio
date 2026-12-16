import { areaOf } from './area-of'
import { areaId, environmentId, HISTORY_ID, serviceId, spotId } from './map-place'
import type { SecurityFinding } from './security-finding'

/** Where on the map a finding is pinned. Live infrastructure: the service it is about, else its environment. In the
 *  code: the file it is in when the map marks it, else the area the file is in, else the code's history, for a secret
 *  in a file no longer there. */
export function threatPlace(
  finding: Pick<SecurityFinding, 'path' | 'environment' | 'service'>,
  placeIds: ReadonlySet<string>,
): string {
  if (finding.environment) {
    const service = serviceId(finding.environment, finding.service)
    return placeIds.has(service) ? service : environmentId(finding.environment)
  }
  if (placeIds.has(spotId(finding.path))) return spotId(finding.path)
  if (placeIds.has(areaId(areaOf(finding.path)))) return areaId(areaOf(finding.path))
  return HISTORY_ID
}
