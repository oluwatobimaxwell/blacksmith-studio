import type { TaskStatusEnum } from '@blacksmith/api'
import { parseStepRecord, stepText } from './step-record'
import { TASK_STATUS_META } from './task-meta'

/** The kind of a step working a Flow ticket. */
export const FLOW_STEP_KIND = 'flow'

/** The tools that work a Flow ticket, each drawn as a card of the ticket. */
export const FLOW_STEP_TOOLS = [
  'write_ticket_draft',
  'approve_ticket_draft',
  'ask_for_draft_changes',
  'hand_ticket_back',
  'set_task_status',
] as const
export type FlowStepTool = (typeof FLOW_STEP_TOOLS)[number]

/** A Flow ticket's intent or spec written or reviewed, the ticket moved or handed back, as its tool call carried it:
 *  never the text. */
export interface FlowStep {
  tool: FlowStepTool
  taskId: string
  /** The part written or reviewed, 'intent' or 'spec'; empty otherwise. */
  part: string
  /** The stage moved to; empty for a part written. */
  status: string
}

/** The step kept on a `flow` step, or null when the line is not one. */
export function parseFlowStep(line: string): FlowStep | null {
  const called = parseStepRecord(line)
  const tool = FLOW_STEP_TOOLS.find((each) => each === called?.tool)
  return tool
    ? { tool, taskId: stepText(called?.task_id), part: stepText(called?.part), status: stepText(called?.status) }
    : null
}

/** What a Flow tool answered: whether it went through, and the refusal's reason when it did not. */
export function flowStepAnswer(text: string): { ok: boolean; message: string } | null {
  const answer = parseStepRecord(text)
  if (!answer) return null
  return { ok: answer.ok !== false, message: stepText(answer.message) }
}

/** What each call did, in a line, and the line when it could not. */
const FLOW_STEP_LINES: Record<FlowStepTool, (step: FlowStep) => [done: string, refused: string]> = {
  write_ticket_draft: ({ part }) => [`Wrote the ${part}`, `Couldn't save the ${part}`],
  approve_ticket_draft: ({ part }) => [`Approved the ${part}`, `Couldn't approve the ${part}`],
  ask_for_draft_changes: ({ part }) => [`Asked for changes to the ${part}`, `Couldn't ask for changes to the ${part}`],
  hand_ticket_back: () => ['Handed the ticket back to its owner', "Couldn't hand the ticket back"],
  set_task_status: ({ status }) => {
    const stage = TASK_STATUS_META[status as TaskStatusEnum]?.label ?? status
    return [`Moved the ticket to ${stage}`, `Couldn't move the ticket to ${stage}`]
  },
}

/** What the call did, in a line: what it wrote, reviewed or moved, or that it could not. */
export function flowStepText(step: FlowStep, ok = true): string {
  const [done, refused] = FLOW_STEP_LINES[step.tool](step)
  return ok ? done : refused
}
