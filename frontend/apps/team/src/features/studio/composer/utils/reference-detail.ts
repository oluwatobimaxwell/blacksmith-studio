import { lineRangeLabel, type CodeReference } from './code-references'
import { splitPath } from '../../utils/split-path'

/** The quiet line under a code reference: its lines and whether something was said about them, or else the folder
 *  it is in. */
export function referenceDetail(reference: CodeReference): string {
  if (reference.kind === 'lines') {
    const lines = lineRangeLabel(reference.start, reference.end)
    return reference.note ? `${lines} · with a comment` : lines
  }
  return splitPath(reference.path).folder || 'Codebase'
}
