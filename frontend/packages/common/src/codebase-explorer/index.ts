/**
 * A codebase to browse: a lazy folder tree and a file viewer, reading the project's checkout or one ticket's branch.
 * Import from `@blacksmith/common/codebase-explorer`.
 */
export * from './components'
export {
  carriesCodePath,
  imageDataUrl,
  languageForPath,
  readCodePathDrag,
  startCodePathDrag,
  type DraggedCodePath,
} from './utils'
export type { CodebaseSource } from '../queries/projects'
