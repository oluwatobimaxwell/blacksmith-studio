import { memo } from 'react'
import { usePreviewSteps } from '../preview-step/preview-steps-context'
import type { TestingBlock } from '../../utils/timeline-types'
import { AnsweredTestCase } from './answered-test-case'

interface Props {
  latest: TestingBlock | null
  tries: number
  mark: TestingBlock | null
  isRunLive: boolean
}

/** One test case's calls in a turn, drawn as its card inside a code chat; nothing outside one. Takes the calls
 *  themselves, which a turn keeps as they were, so a card stands still while the rest of the turn streams. */
export const TestCaseSegment = memo(function TestCaseSegment(props: Props) {
  const chat = usePreviewSteps()
  return chat ? <AnsweredTestCase chat={chat} {...props} /> : null
})
