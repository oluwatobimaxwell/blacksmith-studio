import { storedFileAttachment } from '@blacksmith/common/utils'
import { useCaseDrawer } from '../../qa/hooks/use-case-drawer'
import type { TestingBlock } from '../utils/timeline-types'
import type { StudioPreviewSteps } from './use-studio-preview-steps'
import { useTestingStep } from './use-testing-step'

interface Args {
  chat: StudioPreviewSteps
  latest: TestingBlock | null
  tries: number
  mark: TestingBlock | null
  isRunLive: boolean
}

/** One test case as the tester works on it: its latest try on the preview and its mark, each as its card reads it,
 *  the case as the checklist holds it now, and that case open whole in the card's own drawer. */
export function useTestCaseRun({ chat, latest, tries, mark, isRunLive }: Args) {
  const tried = useTestingStep({ chat, block: latest, isRunLive })
  const marked = useTestingStep({ chat, block: mark, isRunLive })
  const shown = mark ? marked : tried
  const testedCase = marked.testedCase ?? tried.testedCase
  const drawer = useCaseDrawer()
  return {
    latest: latest && tried,
    mark: mark && marked,
    tries,
    /** What the tester saw, once it marked the case. */
    note: mark?.step.note ?? '',
    isFailed: mark?.step.result === 'failed',
    status: shown.status,
    refusal: shown.refusal,
    /** Once marked, the screenshots kept with the mark; until then, the latest try's. */
    shots: mark ? marked.evidence.map(storedFileAttachment) : tried.shot ? [storedFileAttachment(tried.shot)] : [],
    testedCase,
    target: chat.target,
    /** Opens the case in the drawer; none without a case. */
    openCase: testedCase ? () => drawer.openCase(testedCase.id) : null,
    drawer,
  }
}

export type TestCaseRun = ReturnType<typeof useTestCaseRun>
