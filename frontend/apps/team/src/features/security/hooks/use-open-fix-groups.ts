import { useMemo } from 'react'
import { useSecurityFindings } from '@/api/hooks/security'
import { fixGroups, toPageFinding } from '../utils'

/** The project's fixes still to make, read again as scans and mutes change them; none read while not wanted. */
export function useOpenFixGroups(projectId: string, isWanted = true) {
  const { data } = useSecurityFindings(projectId, 'open', isWanted)
  return useMemo(() => fixGroups((data ?? []).map(toPageFinding)), [data])
}
