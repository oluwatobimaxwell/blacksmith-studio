import { REPO_ID, type MapPlace } from './map-place'
import { placeIndex } from './place-index'
import type { SecurityFinding } from './security-finding'

/** The findings at a place on the map: pinned to it, or to a file under it; with no place, or the repository, all of
 *  them. */
export function findingsAt<T extends Pick<SecurityFinding, 'path' | 'environment' | 'service'>>(
  findings: readonly T[],
  places: readonly MapPlace[],
  place: string | null,
): T[] {
  if (!place || place === REPO_ID) return [...findings]
  const { placeOf, parentOf } = placeIndex(places)
  return findings.filter((finding) => {
    const at = placeOf(finding)
    return at === place || parentOf(at) === place
  })
}
