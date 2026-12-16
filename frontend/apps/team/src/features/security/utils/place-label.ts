import type { MapPlace } from './map-place'

/** A place on the map by name; null with none picked, or one the map no longer has. */
export function placeLabel(places: readonly MapPlace[], id: string | null): string | null {
  return places.find((place) => place.id === id)?.label ?? null
}
