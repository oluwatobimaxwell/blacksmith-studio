import type { AgentActivity } from './agent-activity'

/** Whether two accounts of the agent at work say the same: its name and the area it claimed. */
export const sameActivity = (a: AgentActivity | null, b: AgentActivity) =>
  !!a && a.name === b.name && JSON.stringify(a.claim) === JSON.stringify(b.claim)
