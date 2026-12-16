import type { MapPlace } from './map-place'
import { placeIndex } from './place-index'
import { threatsAt, type PlaceThreats } from './place-threats'
import { SEVERITY_RADIUS } from './radar-geometry'
import type { RadarSector } from './radar-sectors'
import type { SecurityFinding } from './security-finding'
import { severityRank } from './severity-look'

/** The threats at one place, kept together: in its slot of its slice, as far out as the worst of them is mild, each
 *  threat its own dot, worst first. */
export interface RadarCluster {
  placeId: string
  label: string
  angle: number
  distance: number
  threats: PlaceThreats
  findings: SecurityFinding[]
}

/** A cluster for every place that holds an open threat. */
export function radarClusters(
  sectors: readonly RadarSector[],
  places: readonly MapPlace[],
  threats: ReadonlyMap<string, PlaceThreats>,
  findings: readonly SecurityFinding[],
): RadarCluster[] {
  const labels = new Map(places.map((place) => [place.id, place.label]))
  const { placeOf } = placeIndex(places)
  const worstFirst = [...findings].sort((a, b) => severityRank(a.severity) - severityRank(b.severity))
  return sectors.flatMap((sector) =>
    sector.slots.flatMap((slot) => {
      const found = threatsAt(threats, slot.placeId)
      if (!found.worst) return []
      return [
        {
          placeId: slot.placeId,
          label: labels.get(slot.placeId) ?? '',
          angle: slot.angle,
          distance: SEVERITY_RADIUS[found.worst],
          threats: found,
          findings: worstFirst.filter((finding) => placeOf(finding) === slot.placeId),
        },
      ]
    }),
  )
}
