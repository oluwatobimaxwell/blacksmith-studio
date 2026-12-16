import { useMemo } from 'react'
import { fixGroups, postureGrade } from '../utils'
import { useMapPlaces } from './use-map-places'
import type { SecurityData } from './use-security-data'
import { useSecurityRadar } from './use-security-radar'

/** The scanner over the project: its places, the threats left to fix as fixes, the grade they give it, and the radar
 *  sweeping them, with `place` picked on it. */
export function useSecurityScanner(data: SecurityData, place: string | null) {
  const places = useMapPlaces(data.overview, data.openFindings)
  const openGroups = useMemo(() => fixGroups(data.openFindings), [data.openFindings])
  const grade = useMemo(
    () => (data.overview ? postureGrade(data.overview.open_by_severity, openGroups) : null),
    [data.overview, openGroups],
  )
  const radar = useSecurityRadar(places, data.openFindings, data.isScanning, place)
  return { places, openGroups, grade, radar }
}

export type SecurityScannerState = ReturnType<typeof useSecurityScanner>
