import { useMemo } from 'react'
import { placeThreats, radarClusters, radarSectors, sectorOf, type MapPlace, type SecurityFinding } from '../utils'
import { useRadarSweep } from './use-radar-sweep'

/** The project as the radar draws it: a slice per folder, a cluster of threats per place holding any, the sweep and the slice
 *  under it, and the place picked with its slice. */
export function useSecurityRadar(
  places: readonly MapPlace[],
  findings: readonly SecurityFinding[],
  isScanning: boolean,
  picked: string | null,
) {
  const threats = useMemo(() => placeThreats(findings, places), [findings, places])
  const sectors = useMemo(() => radarSectors(places, threats), [places, threats])
  const clusters = useMemo(
    () => radarClusters(sectors, places, threats, findings),
    [sectors, places, threats, findings],
  )
  const sweep = useRadarSweep(sectors, isScanning)
  return {
    sectors,
    clusters,
    sweep,
    pickedSector: sectorOf(sectors, picked),
    reading: sectors.find((sector) => sector.id === sweep.reading)?.label ?? null,
  }
}
