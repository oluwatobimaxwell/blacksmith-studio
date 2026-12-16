import type { CodeReference } from './code-reference'

/** One key per thing pointed at: the same file twice, or the same lines twice, is one reference. */
export function referenceKey(reference: CodeReference): string {
  if (reference.kind === 'path') return `path:${reference.path}`
  return `lines:${reference.path}:${reference.side}:${reference.start}-${reference.end}`
}
