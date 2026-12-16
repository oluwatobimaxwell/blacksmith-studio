import { useChatView } from '../../chat-view'
import type { DocumentValues, DocumentWrite, DocumentWriter } from '../types'
import { writingPresence } from '../utils/writing-presence'
import { useDocumentSections } from './use-document-sections'
import { useDocumentWriting } from './use-document-writing'

interface Options<V, W extends DocumentWrite> {
  /** The document's values, which the assistant's writes go into. */
  values: DocumentValues<V>
  /** When it was last saved, on the server's clock: a write older than that is history, and stays out. Null for a
   *  document never saved, where every write is in. */
  savedAt: string | null
  /** The values with one write in them; only the part written changes. */
  apply: (values: V, write: W) => V
  /** Who writes in it, as the page shows them while they write. */
  writer: DocumentWriter
}

/** A document an assistant writes in beside the person: its sections, their writes for this editor played into the
 *  page one part at a time, and where they are writing. */
export function useAssistedDocument<V, W extends DocumentWrite>({ values, savedAt, apply, writer }: Options<V, W>) {
  const sections = useDocumentSections()
  const writing = useDocumentWriting<V, W>({ values, sections, savedAt, apply, view: useChatView() })
  return {
    sections,
    writing,
    presence: writingPresence(writing.section, writer),
  }
}

export type AssistedDocument = ReturnType<typeof useAssistedDocument>
