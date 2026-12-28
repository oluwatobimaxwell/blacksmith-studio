import type { FlowDraft } from '@blacksmith/api'
import type { NextStep } from './derive-next-step'
import { DRAFT_COPY } from './draft-copy'

/** A Flow ticket in Plan or Specs, its part not approved yet: the next step is approving it once it is written, or
 *  waiting while the planning agent writes it. */
export function flowDraftStep(awaited: FlowDraft, canApprove: boolean): NextStep {
  const copy = DRAFT_COPY[awaited.part]
  const isWritten = awaited.text.trim() !== ''
  return {
    title: isWritten ? `Approve the ${awaited.part}` : `The ${awaited.part} is being written`,
    body: isWritten ? copy.awaiting : copy.drafting,
    action: isWritten && canApprove ? 'approve-draft' : null,
    actionLabel: `Approve the ${awaited.part}`,
    secondaryAction: null,
    secondaryLabel: '',
    isOurFault: false,
  }
}
