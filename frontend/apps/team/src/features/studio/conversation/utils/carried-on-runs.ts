import type { TimelineAtom } from './timeline-atoms'

/** The runs a later run carries on from, after their session stopped responding: the request went on in the next. */
export function carriedOnRuns(atoms: readonly TimelineAtom[]): Set<string> {
  const ids = new Set<string>()
  for (const atom of atoms) {
    if (atom.type === 'start' && atom.run.continues) ids.add(atom.run.continues)
  }
  return ids
}
