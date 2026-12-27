import { useMemo } from 'react'
import { testingStepAnswer } from '@blacksmith/common'
import { usePreviewShot } from '@/api/hooks/project-sessions'
import { useOptionalQa } from '../../qa/components/qa/qa-context'
import { useOpenStudioTab } from '../../screen/hooks/use-open-studio-tab'
import { markEvidence } from '../utils/mark-evidence'
import { testingStepStatus } from '../utils/testing-step-status'
import type { TestingBlock } from '../utils/timeline-types'
import type { StudioPreviewSteps } from './use-studio-preview-steps'
import { useToolAnswer } from './use-tool-answer'

interface Args {
  chat: StudioPreviewSteps
  /** The call, or null for none yet: a case not tried or not marked. */
  block: TestingBlock | null
  isRunLive: boolean
}

/** A testing tool call in the chat: what it answered, how its card stands, the case it marked or tried as the
 *  checklist holds it now, and the screenshots: kept with this mark, or taken on this try. */
export function useTestingStep({ chat, block, isRunLive }: Args) {
  const { text, isWaiting } = useToolAnswer({
    projectId: chat.projectId,
    target: chat.target,
    runId: block?.runId ?? '',
    ref: block?.ref ?? '',
    isRunLive,
  })
  const qa = useOptionalQa()
  const answer = useMemo(() => testingStepAnswer(text), [text])
  const step = block?.step
  const testedCase = step?.caseId ? qa?.cases.find((each) => each.id === step.caseId) : undefined
  const sessionId = chat.target.kind === 'session' ? chat.target.sessionId : null
  const { data: shot } = usePreviewShot(sessionId, step?.tool === 'use_preview' ? (answer?.shot ?? '') : '')
  return {
    answer,
    isWaiting: Boolean(block) && isWaiting,
    status: step ? testingStepStatus(step, answer, isWaiting) : null,
    refusal: answer?.ok === false ? answer.message : '',
    testedCase,
    evidence: step?.tool === 'mark_test_case' ? markEvidence(testedCase, step, answer?.mark ?? '') : [],
    shot: shot ?? null,
    openTests: useOpenStudioTab(chat.target, 'tests'),
    /** The case marked or tried, open in the Test cases tab beside the chat; none without one. */
    openCase: useOpenStudioTab(testedCase ? chat.target : null, 'tests', { testCase: step?.caseId }),
  }
}

export type TestingStepState = ReturnType<typeof useTestingStep>
