import { tokenAt } from '@blacksmith/ui-kit/theme'
import type { RadarSector } from './radar-sectors'
import { SEVERITY_LOOK } from './severity-look'

/** A slice's tint: stronger when picked, else faint in its worst threat's colour, else none. */
export function wedgeFill(sector: RadarSector, picked: string | null): string {
  if (sector.id === picked) return tokenAt('ink', 7)
  return sector.threats.worst ? tokenAt(SEVERITY_LOOK[sector.threats.worst].color, 6) : 'transparent'
}
