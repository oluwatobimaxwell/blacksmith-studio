import { ChatCardRow, Text } from '@blacksmith/ui-kit'
import type { TestingAnswer } from '@blacksmith/common'
import { SiteAddress } from '../preview-step/site-address'
import { StepPending } from '../preview-step/step-pending'

interface Props {
  answer: TestingAnswer | null
  isWaiting: boolean
}

/** A try on the preview, inside its card: opening while it waits, then the page it ended on and the step that failed. */
export function PreviewTryRows({ answer, isWaiting }: Props) {
  if (!answer && isWaiting)
    return (
      <ChatCardRow>
        <StepPending text="Opening the preview…" />
      </ChatCardRow>
    )
  if (!answer?.ok || !answer.address) return null
  return (
    <ChatCardRow>
      <SiteAddress url={answer.address} />
      {answer.failed && (
        <Text fontSize="13px" color="danger">
          {answer.failed}
        </Text>
      )}
    </ChatCardRow>
  )
}
