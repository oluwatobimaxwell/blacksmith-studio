import { MousePointerClick } from 'lucide-react'
import { AttachmentRow, ChatStep } from '@blacksmith/ui-kit'
import { testingStepText, type TestingStep } from '@blacksmith/common'
import { storedFileAttachment } from '@blacksmith/common/utils'
import type { TestingStepState } from '../../hooks/use-testing-step'
import { PreviewTryRows } from './preview-try-rows'
import { TestingRefusal } from './testing-refusal'

interface Props {
  step: TestingStep
  state: TestingStepState
}

/** The preview tried, or the app started in the sandbox, for no one test case, as a line; opened, the page it ended
 *  on, the step that failed, and the screenshot, which opens in the viewer. A try for a case is drawn with its case. */
export function PreviewTriedCard({ step, state }: Props) {
  const { shot } = state
  return (
    <ChatStep icon={MousePointerClick} title={testingStepText(step)} standing={state.status}>
      {state.answer?.ok && state.answer.address && <PreviewTryRows answer={state.answer} />}
      {shot && <AttachmentRow attachments={[storedFileAttachment(shot)]} />}
      {state.refusal && <TestingRefusal text={state.refusal} />}
    </ChatStep>
  )
}
