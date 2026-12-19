import { useMemo } from 'react'
import { useAppAudit, type AppAuditView } from '@/api/hooks/apps'
import { useCurrentWorkspace } from '@/shared/hooks'
import { auditHighlightOf } from '../utils/audit/audit-line'
import { groupAuditEntries } from '../utils/audit/group-audit-entries'

export function useAppActivity(installationId: string, view: AppAuditView, isOpen: boolean) {
  const workspaceId = useCurrentWorkspace().workspaceId ?? ''
  const changes = useAppAudit(workspaceId, installationId, 'changes')
  const history = useAppAudit(workspaceId, installationId, view, isOpen && view !== 'changes')
  const selected = view === 'changes' ? changes : history
  return {
    changes,
    highlights: useMemo(() => changes.entries.slice(0, 2).map(auditHighlightOf), [changes.entries]),
    history: selected,
    groups: useMemo(() => (isOpen ? groupAuditEntries(selected.entries) : []), [isOpen, selected.entries]),
  }
}
