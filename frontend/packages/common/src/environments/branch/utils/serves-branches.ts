/** Whether an environment of `kind` serves branches, each deployed on its own, rather than one branch it is set to. */
export function servesBranches(kind: string | undefined): boolean {
  return kind === 'feature'
}
