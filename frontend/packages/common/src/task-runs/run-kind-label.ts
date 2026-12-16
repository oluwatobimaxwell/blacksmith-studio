/** What a teammate is doing in a run, as the studio heads it. */
export const RUN_KIND_LABEL: Record<string, string> = {
  turn: 'Working on the ticket',
  pull_request: 'Opening the pull request',
}

/** The run's label, or a plain one for a kind this client does not know yet. */
export function runKindLabel(kind: string): string {
  return RUN_KIND_LABEL[kind] ?? 'Working on the ticket'
}
