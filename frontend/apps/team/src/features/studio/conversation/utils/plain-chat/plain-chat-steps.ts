import { ARTIFACT_TOOLS, type WorkStep } from '@blacksmith/common'
import type { ContentBlock } from '@blacksmith/ui-kit'
import { plainToolLine } from './plain-tool-line'

type ToolUse = Extract<ContentBlock, { type: 'tool_use' }>

const isArtifactTool = (name: string) => (ARTIFACT_TOOLS as readonly string[]).includes(name)

/** A tool call as the step a code chat keeps for it: an artifact tool as its artifact record, any other as its line. */
export function plainToolStep(call: ToolUse, seq: number, at: string): WorkStep {
  if (isArtifactTool(call.name)) {
    const line = JSON.stringify({ tool: call.name, title: call.input.title, document_id: call.input.document_id })
    return { seq, line, kind: 'artefact', at, ref: call.id }
  }
  return { seq, line: plainToolLine(call.name, call.input), kind: 'step', at, ref: call.id }
}

/** Something the agent said, as the step a code chat keeps for it. */
export function plainSaidStep(text: string, seq: number, at: string): WorkStep {
  return { seq, line: text, kind: 'said', at }
}
