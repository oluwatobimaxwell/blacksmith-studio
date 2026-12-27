import type { ChatCardStatusProps } from '@blacksmith/ui-kit'
import type { TestingAnswer, TestingStep } from '@blacksmith/common'

/** How a testing card stands at its header's end: still working, refused, or how the preview or the case went. A mark
 *  answered in words alone, from a run before marks answered with their entry, stands as the result it gave. */
export function testingStepStatus(
  step: TestingStep,
  answer: TestingAnswer | null,
  isWaiting: boolean,
): ChatCardStatusProps | null {
  if (isWaiting && !answer) return { label: 'Working', isWorking: true }
  if (!answer) return step.tool === 'mark_test_case' ? markStatus(step) : null
  if (!answer.ok) return { label: step.tool === 'use_preview' ? "Couldn't open" : 'Not saved', intent: 'warning' }
  if (step.tool === 'use_preview')
    return answer.failed ? { label: 'Step failed', intent: 'warning' } : { label: 'Done', intent: 'success' }
  if (step.tool === 'mark_test_case') return markStatus(step)
  return null
}

function markStatus(step: TestingStep): ChatCardStatusProps {
  return step.result === 'failed' ? { label: 'Failed', intent: 'danger' } : { label: 'Passed', intent: 'success' }
}
