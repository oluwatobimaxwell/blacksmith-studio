import pluralize from 'pluralize'
import { parseStepRecord, stepText } from './step-record'

/** The kind of a step testing the work. */
export const TESTING_STEP_KIND = 'testing'

/** The tools that test the work, each drawn as a card of its own. */
export const TESTING_STEP_TOOLS = ['save_test_cases', 'use_preview', 'mark_test_case'] as const
export type TestingStepTool = (typeof TESTING_STEP_TOOLS)[number]

/** Test cases written, the preview tried or a case marked, as the tool call carried it. */
export interface TestingStep {
  tool: TestingStepTool
  /** The titles of the cases written: `save_test_cases`' alone. */
  titles: string[]
  /** The port of the app the tester started in its sandbox, or null for the deployed preview: `use_preview`'s alone. */
  port: number | null
  /** The case marked, or the case the preview was tried for. */
  caseId: string
  /** The result and the note: `mark_test_case`'s alone. */
  result: string
  note: string
}

const texts = (value: unknown): string[] => (Array.isArray(value) ? value.map(stepText) : [])

/** The step kept on a `testing` step, or null when the line is not one. */
export function parseTestingStep(line: string): TestingStep | null {
  const called = parseStepRecord(line)
  const tool = TESTING_STEP_TOOLS.find((each) => each === called?.tool)
  if (!tool) return null
  return {
    tool,
    titles: texts(called?.titles).filter(Boolean),
    port: typeof called?.port === 'number' ? called.port : null,
    caseId: stepText(called?.case_id),
    result: stepText(called?.result),
    note: stepText(called?.note),
  }
}

/** What a testing tool answered: whether it went through, what it said, and for the preview where it ended, the
 *  step that failed and the screenshot kept. */
export interface TestingAnswer {
  ok: boolean
  message: string
  address: string
  failed: string
  /** The kept screenshot's id, or '' when none was kept. */
  shot: string
  /** The entry a mark made in its case's history, or '' from a run before marks named it. */
  mark: string
}

export function testingStepAnswer(text: string): TestingAnswer | null {
  const answer = parseStepRecord(text)
  if (!answer) return null
  return {
    ok: answer.ok !== false,
    message: stepText(answer.message) || stepText(answer.text),
    address: stepText(answer.address),
    failed: stepText(answer.failed),
    shot: stepText(answer.shot),
    mark: stepText(answer.mark),
  }
}

/** What the call did, in a line, for the activity log. */
export function testingStepText(step: TestingStep): string {
  if (step.tool === 'save_test_cases') return `Wrote ${pluralize('test case', step.titles.length, true)}`
  if (step.tool === 'use_preview') return step.port ? 'Running the app' : 'Opening the preview'
  return step.result === 'failed' ? 'Failed a test case' : 'Passed a test case'
}
