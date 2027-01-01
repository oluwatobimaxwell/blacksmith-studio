import { Text } from '@blacksmith/ui-kit'
import type { TestingAnswer } from '@blacksmith/common'
import { SiteAddress } from '../preview-step/site-address'

interface Props {
  answer: TestingAnswer | null
}

/** A try on the preview, under its step: the page it ended on and the step that failed. */
export function PreviewTryRows({ answer }: Props) {
  if (!answer?.ok || !answer.address) return null
  return (
    <>
      <SiteAddress url={answer.address} />
      {answer.failed && (
        <Text fontSize="12.5px" color="danger">
          {answer.failed}
        </Text>
      )}
    </>
  )
}
