/** What Claude Code writes into the transcript where a turn was stopped mid-reply, mid-tool or not. */
const INTERRUPTED = /^\[Request interrupted by user(?: for tool use)?\]$/

/** Whether something the agent seems to have said is the mark of its turn being stopped, drawn as a line of its own. */
export function isInterruptText(text: string): boolean {
  return INTERRUPTED.test(text.trim())
}
