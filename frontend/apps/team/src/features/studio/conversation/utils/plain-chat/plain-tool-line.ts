import { stepText } from '@blacksmith/common'

type LineOf = (input: Record<string, unknown>) => string

const where = (input: Record<string, unknown>) => stepText(input.path) || '.'

/** The agent's code tools in the words a code chat's steps use, so their lines read and group the same. */
const LINES: Record<string, LineOf> = {
  read_file: (input) => `Reading \`${where(input)}\``,
  list_dir: (input) => `Looking at \`${where(input)}\``,
  view_tree: (input) => `Looking at \`${where(input)}\``,
  grep_files: (input) => `Searching for \`${stepText(input.pattern)}\``,
  ask_codebase: (input) => `Looking through the code for \`${stepText(input.question)}\``,
}

/** A tool call of a plain chat's agent as a step's line: its own words when it has some, its name otherwise. */
export function plainToolLine(tool: string, input: Record<string, unknown>): string {
  return LINES[tool]?.(input) ?? `Used \`${tool.replaceAll('_', ' ')}\``
}
