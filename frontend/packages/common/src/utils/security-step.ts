import pluralize from 'pluralize'
import { parseStepRecord, stepText } from './step-record'

/** The tools that act on the project's security findings. */
export const SECURITY_TOOLS = ['mute_security_findings', 'write_fix_ticket'] as const
export type SecurityTool = (typeof SECURITY_TOOLS)[number]

/** Findings the agent acted on, as its tool call carried them: never the note on why. */
export interface SecurityStep {
  tool: SecurityTool
  findingIds: string[]
}

/** The step kept on a `security` step, or null when the line is not one. */
export function parseSecurityStep(line: string): SecurityStep | null {
  const called = parseStepRecord(line)
  const tool = SECURITY_TOOLS.find((each) => each === called?.tool)
  const ids = Array.isArray(called?.finding_ids) ? called.finding_ids.map(stepText).filter(Boolean) : []
  return tool ? { tool, findingIds: ids } : null
}

/** What it did, in a few words, for a line of the activity log. */
export function securityStepText(step: SecurityStep): string {
  const findings = pluralize('finding', step.findingIds.length, true)
  return step.tool === 'mute_security_findings' ? `Muted ${findings}` : `Wrote a fix ticket for ${findings}`
}
