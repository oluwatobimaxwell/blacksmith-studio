import type { PrStatusState } from '../hooks/use-pr-status'
import { mergeAction } from '../utils/pr-status-copy'
import { developerOf, TeammateConfirmModal } from '../../screen/components/teammate-confirm-modal'

/** The question asked before the branch is brought up to date. Mounted once for the studio, so the panel and the quick
 *  actions open the same one. */
export function PrConfirms({ pr }: { pr: PrStatusState }) {
  const status = pr.status
  if (!status) return null
  const base = status.base_ref || 'the base branch'
  const isConflict = mergeAction(status) === 'conflicts'
  const person = developerOf(pr.teammate, pr.teammateName)
  return (
    <TeammateConfirmModal
      isOpen={pr.conflicts.confirm.isOpen}
      onClose={pr.conflicts.confirm.onClose}
      onConfirm={pr.conflicts.send}
      isPending={pr.conflicts.isSending}
      eyebrow={isConflict ? 'Fix the conflicts?' : 'Bring it up to date?'}
      message={
        isConflict
          ? `Do you want me to fix the conflicts with ${base}? I'll merge ${base} into the branch, resolve what conflicts, and push.`
          : `Do you want me to bring the branch up to date with ${base}? I'll merge ${base} in, check nothing broke, and push.`
      }
      confirmLabel={isConflict ? 'Fix conflicts' : 'Bring up to date'}
      person={person}
    />
  )
}
