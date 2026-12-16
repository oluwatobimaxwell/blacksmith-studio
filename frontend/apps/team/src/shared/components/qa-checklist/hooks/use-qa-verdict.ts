import type { QaCase } from '@blacksmith/api'
import { useQaMarkDrawer } from './use-qa-mark-drawer'
import type { QaCaseActions } from './use-qa-case-actions'

/** Passing and failing one case, however the buttons look: a pass is one click and pressed again clears it; a
 *  failure opens the drawer for what went wrong. */
export function useQaVerdict(actions: QaCaseActions, qaCase: QaCase) {
  const failing = useQaMarkDrawer(actions, qaCase, 'failed')
  const isPassed = qaCase.result === 'passed'
  return {
    isPassed,
    isFailed: qaCase.result === 'failed',
    isMarking: actions.isMarking,
    togglePass: () => (isPassed ? actions.clear(qaCase.id) : actions.pass(qaCase.id)),
    failing,
  }
}
