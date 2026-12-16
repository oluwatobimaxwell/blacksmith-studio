import type { CodeReference, LinesReference, PathReference } from './code-reference'
import { linesBlock } from './lines-block'

const pathToken = (reference: PathReference) => `@${reference.path}${reference.isFolder ? '/' : ''}`

/**
 * A message to the teammate with the code it points at: the files and folders
 * first, as `@path`, then each run of lines quoted with what was said about it,
 * then the words. Plain text the teammate reads as it is, and that
 * `parseMessage` reads back to draw it.
 */
export function formatMessage(references: readonly CodeReference[], text: string): string {
  const paths = references.filter((each): each is PathReference => each.kind === 'path')
  const lines = references.filter((each): each is LinesReference => each.kind === 'lines')
  return [paths.map(pathToken).join(' '), ...lines.map(linesBlock), text.trim()].filter(Boolean).join('\n\n')
}
