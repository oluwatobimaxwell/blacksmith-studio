import type { CodeReference } from './code-reference'
import { isFolderPath } from './is-folder-path'

/** The file a reference opens on the Code page; none for a folder, which opens the page alone. */
export const pathToOpen = (reference: CodeReference): string | null => (isFolderPath(reference) ? null : reference.path)
