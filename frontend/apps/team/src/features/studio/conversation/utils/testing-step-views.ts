import type { ComponentType } from 'react'
import type { TestingStep, TestingStepTool } from '@blacksmith/common'
import type { TestingStepState } from '../hooks/use-testing-step'
import { CasesWrittenCard } from '../components/testing-step/cases-written-card'
import { PreviewTriedCard } from '../components/testing-step/preview-tried-card'

/** The card each testing tool is drawn as on its own; a case marked is always drawn with its case's card. */
export const TESTING_STEP_VIEWS: Partial<
  Record<TestingStepTool, ComponentType<{ step: TestingStep; state: TestingStepState }>>
> = {
  save_test_cases: CasesWrittenCard,
  use_preview: PreviewTriedCard,
}
