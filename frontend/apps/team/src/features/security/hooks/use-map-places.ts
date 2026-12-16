import { useMemo } from 'react'
import type { SecurityOverview } from '@blacksmith/api'
import { mapPlaces, type SecurityFinding } from '../utils'

/** The places on the project's map, from the last scan's map, or from the findings of a scan that kept none. */
export function useMapPlaces(overview: SecurityOverview | undefined, findings: readonly SecurityFinding[]) {
  const map = overview?.latest_scan?.project_map
  const repository = overview?.repository ?? 'Repository'
  return useMemo(() => mapPlaces(map, repository, findings), [map, repository, findings])
}
