import { MousePointerClick } from 'lucide-react'
import { AttachmentRow, ChatCard, ChatCardRow, ChatCardStatus } from '@blacksmith/ui-kit'
import { testingStepText, type TestingStep } from '@blacksmith/common'
import { storedFileAttachment } from '@blacksmith/common/utils'
import type { TestingStepState } from '../../hooks/use-testing-step'
import { PreviewTryRows } from './preview-try-rows'
import { TestingRefusal } from './testing-refusal'

interface Props {
  step: TestingStep
  state: TestingStepState
}

/** The preview tried, or the app started in the sandbox, for no one test case: the page it ended on, the step that
 *  failed, and the screenshot, which opens in the viewer. A try for a case is drawn with its case's card. */
export function PreviewTriedCard({ step, state }: Props) {
  const { shot } = state
  return (
    <ChatCard
      icon={MousePointerClick}
      title={testingStepText(step)}
      status={state.status && <ChatCardStatus {...state.status} />}
    >
      <PreviewTryRows answer={state.answer} isWaiting={state.isWaiting} />
      {shot && (
        <ChatCardRow>
          <AttachmentRow attachments={[storedFileAttachment(shot)]} />
        </ChatCardRow>
      )}
      {state.refusal && <TestingRefusal text={state.refusal} />}
    </ChatCard>
  )
}
