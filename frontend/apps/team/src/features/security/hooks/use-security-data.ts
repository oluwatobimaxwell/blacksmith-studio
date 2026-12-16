import { useMemo } from 'react'
import { parseApiError } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useScanNow, useSecurityFindings, useSecurityOverview } from '@/api/hooks/security'
import { toPageFinding, type FixTab } from '../utils'

/** What the scans found: the project's standing, its open findings, those of the tab shown, and scanning it now. */
export function useSecurityData(projectId: string, tab: FixTab) {
  const toast = useToast()
  const overview = useSecurityOverview(projectId)
  const open = useSecurityFindings(projectId, 'open')
  const other = useSecurityFindings(projectId, tab === 'open' ? 'fixed' : tab, tab !== 'open')
  const scanNow = useScanNow(projectId)
  const openFindings = useMemo(() => (open.data ?? []).map(toPageFinding), [open.data])
  const tabFindings = useMemo(
    () => (tab === 'open' ? openFindings : (other.data ?? []).map(toPageFinding)),
    [tab, openFindings, other.data],
  )
  return {
    overview: overview.data,
    openFindings,
    tabFindings,
    isLoading: overview.isLoading,
    isListLoading: tab === 'open' ? open.isLoading : other.isLoading,
    isScanning: Boolean(overview.data?.scan_under_way) || scanNow.isPending,
    scanNow: () =>
      scanNow.mutate(
        { path: { project_id: projectId } },
        {
          onError: (error) =>
            toast({ intent: 'danger', title: 'Could not start a scan', description: parseApiError(error).message }),
        },
      ),
  }
}

export type SecurityData = ReturnType<typeof useSecurityData>
