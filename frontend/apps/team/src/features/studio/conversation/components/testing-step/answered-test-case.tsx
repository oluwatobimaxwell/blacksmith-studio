import type { StudioPreviewSteps } from '../../hooks/use-studio-preview-steps'
import { useTestCaseRun } from '../../hooks/use-test-case-run'
import type { TestingBlock } from '../../utils/timeline-types'
import { TestCaseCard } from './test-case-card'

interface Props {
  chat: StudioPreviewSteps
  latest: TestingBlock | null
  tries: number
  mark: TestingBlock | null
  isRunLive: boolean
}

/** One test case's calls, their answers read from the chat's session, as the case's card. */
export function AnsweredTestCase(props: Props) {
  return <TestCaseCard run={useTestCaseRun(props)} />
}
