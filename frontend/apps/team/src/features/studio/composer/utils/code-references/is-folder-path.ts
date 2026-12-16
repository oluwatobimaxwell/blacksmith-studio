import type { CodeReference } from './code-reference'

/** Whether a reference points at a folder rather than a file or lines in one. */
export const isFolderPath = (reference: CodeReference) => reference.kind === 'path' && reference.isFolder
