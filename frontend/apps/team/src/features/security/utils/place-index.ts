import type { MapPlace } from './map-place'
import { threatPlace } from './threat-place'
import type { SecurityFinding } from './security-finding'

/** Where on the map each finding is pinned, and the place each place sits in: the one lookup the threat counts and
 *  the threats list both read. */
export function placeIndex(places: readonly MapPlace[]) {
  const ids = new Set(places.map((place) => place.id))
  const parents = new Map(places.map((place) => [place.id, place.parentId]))
  return {
    placeOf: (finding: Pick<SecurityFinding, 'path' | 'environment' | 'service'>) => threatPlace(finding, ids),
    parentOf: (id: string) => parents.get(id) ?? null,
  }
}
