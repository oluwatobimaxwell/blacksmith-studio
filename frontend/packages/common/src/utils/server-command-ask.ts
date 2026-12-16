import { parseStepRecord, stepText } from './step-record'

/** A command the teammate asked to run on the project's server, as its tool call carried it. */
export interface ServerCommandAsk {
  command: string
  /** What it does and why the teammate needs it, in its words. */
  why: string
}

/** The command kept on a `permit` step, or null when the line is not one. */
export function parseServerCommandAsk(line: string): ServerCommandAsk | null {
  const asked = parseStepRecord(line)
  const command = stepText(asked?.command)
  return command ? { command, why: stepText(asked?.why) } : null
}
