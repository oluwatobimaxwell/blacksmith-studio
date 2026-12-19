import { useMemo } from 'react'
import { useAppAudit, useAppAuditExport } from '@/api/hooks/apps'
import { useCurrentWorkspace } from '@/shared/hooks'
import { auditLineOf } from '../utils'

/** An installed app's Activity: its audit log as lines, more of it on asking, and the whole of it saved as a file. */
export function useAppActivity(installationId: string, appKey: string) {
  const workspaceId = useCurrentWorkspace().workspaceId ?? ''
  const audit = useAppAudit(workspaceId, installationId)
  const exporting = useAppAuditExport(workspaceId, installationId, `${appKey}-audit.csv`)
  return {
    lines: useMemo(() => audit.entries.map(auditLineOf), [audit.entries]),
    count: audit.count,
    isLoading: audit.isLoading,
    hasMore: audit.hasMore,
    isLoadingMore: audit.isLoadingMore,
    loadMore: audit.loadMore,
    exportLog: () => {
      if (!exporting.isPending) exporting.mutate()
    },
    isExporting: exporting.isPending,
  }
}
