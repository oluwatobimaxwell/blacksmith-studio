import type { ToolName } from '../store/board-state'
import { handTool } from './hand-tool'
import { madeBy } from './made-by'
import { makeTool } from './make-tool'
import { selectTool } from './select-tool'
import type { Tool } from './tool'

/** The tool a name stands for. */
export function toolFor(name: ToolName): Tool {
  if (name === 'hand') return handTool
  const made = madeBy(name)
  return made ? makeTool(made.type, made.variant) : selectTool
}
