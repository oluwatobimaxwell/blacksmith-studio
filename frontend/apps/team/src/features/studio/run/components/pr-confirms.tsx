import { ConfirmModal } from '@blacksmith/ui-kit'
import type { PrStatusState } from '../hooks/use-pr-status'
import { mergeAction } from '../utils/pr-status-copy'
import { developerOf, TeammateConfirmModal } from '../../screen/components/teammate-confirm-modal'

interface Props {
  pr: PrStatusState
  /** Merging closes a ticket, which the question says; a chat has none. */
  closesTicket?: boolean
}

/** The questions asked before the pull request is merged or its branch is brought up to date. Mounted once for the studio, so the panel and the quick actions open the same ones. */
export function PrConfirms({ pr, closesTicket = false }: Props) {
  const status = pr.status
  if (!status) return null
  const base = status.base_ref || 'the base branch'
  const isConflict = mergeAction(status) === 'conflicts'
  const person = developerOf(pr.teammate, pr.teammateName)
  return (
    <>
      <ConfirmModal
        isOpen={pr.merge.confirm.isOpen}
        onClose={pr.merge.confirm.onClose}
        onConfirm={pr.merge.send}
        isLoading={pr.merge.isMerging}
        title={`Merge pull request #${status.pr_number} into ${base}?`}
        description={`Its commits go onto ${base} as one commit${closesTicket ? ', and the ticket closes' : ''}. This can't be undone from here.`}
        confirmLabel="Merge"
      />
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
    </>
  )
}
