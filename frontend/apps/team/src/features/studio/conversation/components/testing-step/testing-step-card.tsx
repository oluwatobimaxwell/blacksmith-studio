import { memo } from 'react'
import type { TestingBlock } from '../../utils/timeline-types'
import { usePreviewSteps } from '../preview-step/preview-steps-context'
import { AnsweredTestingStep } from './answered-testing-step'

interface Props {
  block: TestingBlock
  isRunLive: boolean
}

/** Test cases written, or the preview tried for no one case, drawn as its card inside a code chat; nothing outside
 *  one. */
export const TestingStepCard = memo(function TestingStepCard(props: Props) {
  const chat = usePreviewSteps()
  return chat ? <AnsweredTestingStep chat={chat} {...props} /> : null
})
