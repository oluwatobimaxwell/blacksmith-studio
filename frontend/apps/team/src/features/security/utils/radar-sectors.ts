import type { MapPlace } from './map-place'
import { threatsAt, type PlaceThreats } from './place-threats'
import { worseOf } from './severity-look'

/** A place's spot in its slice: the folder or environment itself first, then each of its files or services. */
interface RadarSlot {
  placeId: string
  angle: number
  isFile: boolean
}

/** A slice of the radar: one top folder, one deployed environment, or the code's history, and the threats found
 *  anywhere in it. */
export interface RadarSector {
  id: string
  kind: 'area' | 'environment' | 'history'
  label: string
  start: number
  end: number
  mid: number
  slots: RadarSlot[]
  threats: Pick<PlaceThreats, 'count' | 'worst'>
}

/** The radar's slices, an equal one per top folder and per environment in the order the scanner walks them and the
 *  history last, each shared out between the folder and its files, or the environment and its services. */
export function radarSectors(places: readonly MapPlace[], threats: ReadonlyMap<string, PlaceThreats>): RadarSector[] {
  const owners = places.filter(
    (place) => place.kind === 'area' || place.kind === 'environment' || place.kind === 'history',
  )
  const span = 360 / Math.max(owners.length, 1)
  return owners.map((owner, index) => {
    const start = index * span
    const members = [
      owner,
      ...places.filter((place) => place.parentId === owner.id && (place.kind === 'spot' || place.kind === 'service')),
    ]
    const gap = span / members.length
    const found = members.map((member) => threatsAt(threats, member.id))
    return {
      id: owner.id,
      kind: owner.kind as RadarSector['kind'],
      label: owner.label,
      start,
      end: start + span,
      mid: start + span / 2,
      slots: members.map((member, at) => ({
        placeId: member.id,
        angle: start + gap * (at + 0.5),
        isFile: member.kind !== owner.kind,
      })),
      threats: {
        count: found.reduce((sum, each) => sum + each.count, 0),
        worst: found.reduce<PlaceThreats['worst']>(
          (worst, each) => (each.worst ? worseOf(worst, each.worst) : worst),
          null,
        ),
      },
    }
  })
}

/** The slice the sweep is over at `angle`. */
export function sectorAt(sectors: readonly RadarSector[], angle: number): string | null {
  return sectors.find((sector) => angle >= sector.start && angle < sector.end)?.id ?? null
}

/** The slice a place is in: the folder's own, or the one of the folder a file is in. */
export function sectorOf(sectors: readonly RadarSector[], placeId: string | null): string | null {
  if (!placeId) return null
  return sectors.find((sector) => sector.slots.some((slot) => slot.placeId === placeId))?.id ?? null
}
