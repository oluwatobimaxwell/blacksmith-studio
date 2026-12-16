/** What kind of thing a step did, read off the verb the backend writes it with. */
export type StepKind = 'read' | 'search' | 'command' | 'change' | 'setup' | 'connector' | 'tool'

const KINDS: [prefix: string, kind: StepKind][] = [
  ['reading', 'read'],
  ['looking at', 'read'],
  ['looking through', 'read'],
  ['searching', 'search'],
  ['looking for', 'search'],
  ['running', 'command'],
  // Commands were written "checking" before they could run anything; kept for runs already stored.
  ['checking', 'command'],
  ['writing', 'change'],
  ['editing', 'change'],
  // Any other tool, named as it is: a plain chat's tools the agent has no words of its own for.
  ['used', 'tool'],
]

export function stepKindOf(line: string): StepKind {
  const lower = line.trim().toLowerCase()
  return KINDS.find(([prefix]) => lower.startsWith(prefix))?.[1] ?? 'setup'
}
