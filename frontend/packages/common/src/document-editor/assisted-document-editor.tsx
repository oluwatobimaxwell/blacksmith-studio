import { DocumentWritingTargetContext } from './context'
import { DocumentEditor, type DocumentEditorProps } from './document-editor'
import type { AssistedDocument } from './hooks/use-assisted-document'

export interface AssistedDocumentEditorProps extends Omit<DocumentEditorProps, 'sections' | 'presence'> {
  /** From `useAssistedDocument`: its sections, the assistant's writes and where they are writing. */
  document: AssistedDocument
}

/** A document written with an assistant beside it, in its side panel: their writing for this editor played into the
 *  page part by part as they write it, nothing saved until the person saves. The task, the sprint and the doc pages
 *  are each one of these. */
export function AssistedDocumentEditor({ document, ...editor }: AssistedDocumentEditorProps) {
  return (
    <DocumentWritingTargetContext.Provider value={document.writing.target}>
      <DocumentEditor {...editor} sections={document.sections} presence={document.presence} />
    </DocumentWritingTargetContext.Provider>
  )
}
