import type { MapPlace } from './map-place'
import { placeIndex } from './place-index'
import { worseOf } from './severity-look'
import type { FindingSeverity, SecurityFinding } from './security-finding'

/** The threats at one place: how many, and the worst of them. */
export interface PlaceThreats {
  count: number
  worst: FindingSeverity | null
}

const NONE: PlaceThreats = { count: 0, worst: null }

/** Each place's threats, from the open findings pinned to it. */
export function placeThreats(
  findings: readonly SecurityFinding[],
  places: readonly MapPlace[],
): Map<string, PlaceThreats> {
  const { placeOf } = placeIndex(places)
  const threats = new Map<string, PlaceThreats>()
  const at = (id: string) => threats.get(id) ?? NONE
  for (const finding of findings) {
    const id = placeOf(finding)
    const own = at(id)
    threats.set(id, { ...own, count: own.count + 1, worst: worseOf(own.worst, finding.severity) })
  }
  return threats
}

export function threatsAt(threats: ReadonlyMap<string, PlaceThreats>, id: string): PlaceThreats {
  return threats.get(id) ?? NONE
}
