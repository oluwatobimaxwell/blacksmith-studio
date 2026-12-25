import type { TaskStatusEnum } from '@blacksmith/api'
import { parseStepRecord, stepText } from './step-record'
import { TASK_STATUS_META } from './task-meta'

/** The kind of a step working a Flow ticket. */
export const FLOW_STEP_KIND = 'flow'

/** The tools that work a Flow ticket, each drawn as a card of the ticket. */
export const FLOW_STEP_TOOLS = ['write_ticket_draft', 'set_task_status'] as const
export type FlowStepTool = (typeof FLOW_STEP_TOOLS)[number]

/** A Flow ticket's intent or spec written, or the ticket moved, as its tool call carried it: never the text. */
export interface FlowStep {
  tool: FlowStepTool
  taskId: string
  /** The part written, 'intent' or 'spec'; empty for a move. */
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

/** What the call did, in a line: what it wrote or where it moved the ticket, or that it could not. */
export function flowStepText(step: FlowStep, ok = true): string {
  if (step.tool === 'set_task_status') {
    const stage = TASK_STATUS_META[step.status as TaskStatusEnum]?.label ?? step.status
    return ok ? `Moved the ticket to ${stage}` : `Couldn't move the ticket to ${stage}`
  }
  return ok ? `Wrote the ${step.part}` : `Couldn't save the ${step.part}`
}
