/**
 * A full-window document to write something in, section by section, with a contents rail that follows the reader.
 * Import from `@blacksmith/common/document-editor`.
 */
export * from './components'
export * from './context'
export { AssistedDocumentEditor, type AssistedDocumentEditorProps } from './assisted-document-editor'
export { DocumentEditor, type DocumentEditorProps } from './document-editor'
export * from './hooks'
export type {
  DocumentOutlineItem,
  DocumentPresence,
  DocumentSaveState,
  DocumentValues,
  DocumentWrite,
  DocumentWriter,
  DocumentWriteToolCopy,
} from './types'
export * from './utils'
