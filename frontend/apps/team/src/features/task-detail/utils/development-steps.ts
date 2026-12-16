import type { PipelineStep } from './derive-pipeline'

/** The steps worth a row under Development: not Done, which the status already says, and not a step the plan leaves
 *  out. */
export function developmentSteps(steps: PipelineStep[]): PipelineStep[] {
  return steps.filter((step) => step.key !== 'done' && !step.isUnavailable)
}
