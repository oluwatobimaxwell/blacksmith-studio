import type { QaCaseRecord } from '@blacksmith/api'
import type { QaCaseActions } from './hooks/use-qa-case-actions'
import { QaEvidenceList } from './qa-evidence-list'

/** The files behind the case's standing result, removable while the case can still be marked. */
export function QaCaseEvidence({ actions, qaCase }: { actions: QaCaseActions; qaCase: QaCaseRecord }) {
  return (
    <QaEvidenceList
      evidence={qaCase.evidence}
      onRemove={qaCase.can_mark ? (evidenceId) => actions.dropEvidence(qaCase.id, evidenceId) : undefined}
      isRemoving={actions.isDropping}
    />
  )
}
