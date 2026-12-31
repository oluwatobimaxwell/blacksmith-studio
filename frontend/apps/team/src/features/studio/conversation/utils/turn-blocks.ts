import {
  APP_STEP_KIND,
  parseAppStep,
  ARTIFACT_STEP_KIND,
  FLOW_STEP_KIND,
  GITHUB_STEP_KIND,
  parseFlowStep,
  TESTING_STEP_KIND,
  TODO_STEP_KIND,
  parseTodoStep,
  parseTestingStep,
  connectorCallText,
  parseArtifactStep,
  parseSecurityStep,
  securityStepText,
  parseAskedQuestion,
  parseConnectorCall,
  parsePlanningStep,
  parsePresentedPlan,
  parsePreviewStep,
  parseQuestionAnswer,
  parseServerCommandAsk,
  type WorkStep,
  type WorkStepKind,
} from '@blacksmith/common'
import { stepKindOf, stepParts } from '@/shared/components/activity-log'
import type { ToolStep, TurnBlock } from './timeline-types'
import { isSkillText, skillUsedIn } from './skill-step'
import { isInterruptText } from './interrupt-step'
import { withArtifactStep } from './artifact-blocks'
import { withAppStep } from './app-blocks'
import { withTodoStep } from './todo-blocks'

/** A call to a connector as the conversation shows it: the service and the tool in words, and what it was about as
 *  its target. */
function connectorStepOf(runId: string, step: WorkStep): ToolStep | null {
  const connector = parseConnectorCall(step.line)
  if (!connector) return null
  const action = connectorCallText(connector)
  return {
    ...toolStepOf(runId, step),
    line: connector.detail ? `${action} ${connector.detail}` : action,
    kind: 'connector',
    action,
    target: connector.detail ? { name: connector.detail, context: '', full: connector.detail } : null,
    connector,
  }
}

/** Findings the agent acted on, as the conversation shows it: what it did in words, the findings kept with it. */
function securityStepOf(runId: string, step: WorkStep): ToolStep | null {
  const security = parseSecurityStep(step.line)
  return security ? { ...toolStepOf(runId, { ...step, line: securityStepText(security) }), security } : null
}

/** The steps that read their own line before they show, by kind; any other is shown as it was said. */
const STEP_READERS: Partial<Record<WorkStepKind, (runId: string, step: WorkStep) => ToolStep | null>> = {
  connector: connectorStepOf,
  security: securityStepOf,
}

const readTools = new WeakMap<WorkStep, ToolStep | null>()
const readPayloads = new WeakMap<WorkStep, unknown>()

/** What a step's line holds, read once for each step, so a block read from it is the same the next time round and is
 *  compared by identity rather than by what it holds. A step is of one kind, read by one reader. */
function readPayload<T>(step: WorkStep, read: (line: string) => T): T {
  if (readPayloads.has(step)) return readPayloads.get(step) as T
  const payload = read(step.line)
  readPayloads.set(step, payload)
  return payload
}

/** A step of the work as the conversation shows it, read off its line once for each step: the steps of a run that did
 *  not change are the same steps the next time round. */
function readToolStep(runId: string, step: WorkStep): ToolStep | null {
  if (readTools.has(step)) return readTools.get(step)!
  const tool = (STEP_READERS[step.kind ?? 'step'] ?? toolStepOf)(runId, step)
  readTools.set(step, tool)
  return tool
}

/** A step as the conversation shows it. */
export function toolStepOf(runId: string, step: WorkStep): ToolStep {
  const { action, target } = stepParts(step.line)
  return {
    id: `${runId}:${step.seq}`,
    runId,
    seq: step.seq,
    line: step.line,
    kind: stepKindOf(step.line),
    action,
    target,
    at: step.at ?? null,
    ref: step.ref ?? '',
  }
}

/** The blocks with one more step on the end: prose, questions, commands for the server, steps of getting the work
 *  showing in Previews and skills taken up on their own, everything else run into the work before it, past any skill. A skill's own instructions are left out: the agent read them, it
 *  did not say them. */
export function withStep(blocks: readonly TurnBlock[], runId: string, step: WorkStep): TurnBlock[] {
  if (step.kind === 'said') {
    if (isSkillText(step.line)) return [...blocks]
    if (isInterruptText(step.line)) return [...blocks, { type: 'interrupted', id: `${runId}:${step.seq}` }]
    return [...blocks, { type: 'prose', id: `${runId}:${step.seq}`, text: step.line, isTyping: false }]
  }
  if (step.kind === 'ask') {
    const question = readPayload(step, parseAskedQuestion)
    return question
      ? [...blocks, { type: 'question', id: `${runId}:${step.seq}`, ref: step.ref ?? '', question }]
      : [...blocks]
  }
  if (step.kind === 'plan') {
    const plan = readPayload(step, parsePresentedPlan)
    return plan ? [...blocks, { type: 'plan', id: `${runId}:${step.seq}`, ref: step.ref ?? '', plan }] : [...blocks]
  }
  if (step.kind === 'planning') {
    const isOn = parsePlanningStep(step.line)
    return isOn === null ? [...blocks] : [...blocks, { type: 'planning', id: `${runId}:${step.seq}`, isOn }]
  }
  if (step.kind === 'suggestion')
    return [...blocks, { type: 'suggestion', id: `${runId}:${step.seq}`, text: step.line }]
  if (step.kind === 'answer') {
    const answer = readPayload(step, parseQuestionAnswer)
    return answer ? [...blocks, { type: 'answer', id: `${runId}:${step.seq}`, answer }] : [...blocks]
  }
  if (step.kind === 'permit') {
    const ask = readPayload(step, parseServerCommandAsk)
    return ask ? [...blocks, { type: 'server-command', id: `${runId}:${step.seq}`, ask }] : [...blocks]
  }
  if (step.kind === 'preview') {
    const preview = readPayload(step, parsePreviewStep)
    const id = `${runId}:${step.seq}`
    return preview
      ? [...blocks, { type: 'preview', id, runId, ref: step.ref ?? '', at: step.at ?? null, step: preview }]
      : [...blocks]
  }
  if (step.kind === ARTIFACT_STEP_KIND) {
    const artifact = readPayload(step, parseArtifactStep)
    return artifact
      ? withArtifactStep(blocks, {
          type: 'artifact',
          id: `${runId}:${step.seq}`,
          runId,
          ref: step.ref ?? '',
          step: artifact,
        })
      : [...blocks]
  }
  if (step.kind === FLOW_STEP_KIND) {
    const flow = readPayload(step, parseFlowStep)
    const id = `${runId}:${step.seq}`
    return flow ? [...blocks, { type: 'flow', id, runId, ref: step.ref ?? '', step: flow }] : [...blocks]
  }
  if (step.kind === TESTING_STEP_KIND) {
    const testing = readPayload(step, parseTestingStep)
    const id = `${runId}:${step.seq}`
    return testing ? [...blocks, { type: 'testing', id, runId, ref: step.ref ?? '', step: testing }] : [...blocks]
  }
  if (step.kind === TODO_STEP_KIND) {
    const todo = readPayload(step, parseTodoStep)
    return todo ? withTodoStep(blocks, { type: 'todo', id: `${runId}:${step.seq}`, ...todo }) : [...blocks]
  }
  if (step.kind === GITHUB_STEP_KIND) return [...blocks, { type: 'github', id: `${runId}:${step.seq}` }]
  if (step.kind === APP_STEP_KIND) {
    const app = readPayload(step, parseAppStep)
    if (!app) return [...blocks]
    const id = `${runId}:${step.seq}`
    return withAppStep(blocks, {
      type: 'app',
      id,
      runId,
      key: app.id,
      name: app.name,
      calls: app.tool === 'work' ? [] : [{ tool: app.tool, ref: step.ref ?? '' }],
      work: { type: 'work', id, steps: app.tool === 'work' ? [toolStepOf(runId, { ...step, line: app.line })] : [] },
    })
  }
  const skill = skillUsedIn(step.line)
  if (skill) return [...blocks, { type: 'skill', id: `${runId}:${step.seq}`, name: skill }]
  const tool = readToolStep(runId, step)
  if (!tool) return [...blocks]
  // A skill taken up draws nothing of its own, so the steps either side of it stay one run.
  let at = blocks.length - 1
  while (blocks[at]?.type === 'skill') at -= 1
  const last = blocks[at]
  if (last?.type === 'work')
    return [...blocks.slice(0, at), { ...last, steps: [...last.steps, tool] }, ...blocks.slice(at + 1)]
  return [...blocks, { type: 'work', id: tool.id, steps: [tool] }]
}

/** The blocks with what the agent is writing right now on the end. */
export function withTyping(blocks: readonly TurnBlock[], runId: string, text: string): TurnBlock[] {
  return [...blocks, { type: 'prose', id: `${runId}:typing`, text, isTyping: true }]
}

/** The blocks with a change the agent proposed on the end, where it proposed it. */
export function withProposal(blocks: readonly TurnBlock[], proposalId: string): TurnBlock[] {
  return [...blocks, { type: 'proposal', id: `proposal:${proposalId}`, proposalId }]
}
