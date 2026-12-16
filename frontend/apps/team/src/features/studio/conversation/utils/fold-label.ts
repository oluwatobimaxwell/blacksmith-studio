import pluralize from 'pluralize'
import { toolSummary } from '../../side-panel/utils/tool-summary'
import type { ToolStep } from './timeline-types'

/** What a step did, in words: its action, and what it did it to. */
export function stepSaid(step: ToolStep): string {
  return step.target ? `${step.action} ${step.target.name}` : step.action
}

/** What a folded run of steps says: the step under way while it works; once done, a lone step itself, more what they
 *  did. */
export function foldLabel(steps: readonly ToolStep[], isLive: boolean): string {
  const last = steps[steps.length - 1]
  if (last && (isLive || steps.length === 1)) return stepSaid(last)
  return toolSummary(steps) || pluralize('step', steps.length, true)
}
