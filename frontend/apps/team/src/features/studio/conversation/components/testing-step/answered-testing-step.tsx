import type { StudioPreviewSteps } from '../../hooks/use-studio-preview-steps'
import { useTestingStep } from '../../hooks/use-testing-step'
import type { TestingBlock } from '../../utils/timeline-types'
import { TESTING_STEP_VIEWS } from '../../utils/testing-step-views'

interface Props {
  chat: StudioPreviewSteps
  block: TestingBlock
  isRunLive: boolean
}

/** A testing tool call, its answer read from the chat's session, as its tool's card. */
export function AnsweredTestingStep(props: Props) {
  const state = useTestingStep(props)
  const View = TESTING_STEP_VIEWS[props.block.step.tool]
  return View ? <View step={props.block.step} state={state} /> : null
}
