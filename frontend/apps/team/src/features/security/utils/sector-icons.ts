import { History, Server, type LucideIcon } from 'lucide-react'
import type { RadarSector } from './radar-sectors'

/** The icon beside a slice's name: none for a folder, which most slices are. */
export const SECTOR_ICONS: Record<RadarSector['kind'], LucideIcon | null> = {
  area: null,
  environment: Server,
  history: History,
}
