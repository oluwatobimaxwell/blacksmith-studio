import { useMemo } from 'react'
import type { PageTab } from '@blacksmith/common/route-tabs'
import { useInfrastructuresHrefs } from '@/features/infrastructures'
import { infrastructureTabs } from '../utils'

/** The open environment's pages as tabs; none with no environment open. */
export function useInfrastructureTabs(environmentId: string | null): PageTab[] {
  const hrefs = useInfrastructuresHrefs()
  return useMemo(
    () => (environmentId ? infrastructureTabs(hrefs.environment(environmentId)) : []),
    [hrefs, environmentId],
  )
}
