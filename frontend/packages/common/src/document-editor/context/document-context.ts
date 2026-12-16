import { createContext, useContext } from 'react'
import type { DocumentSections } from '../hooks/use-document-sections'
import type { DocumentPresence } from '../types'

export interface DocumentContextValue extends Pick<DocumentSections, 'register'> {
  presence?: DocumentPresence
}

export const DocumentContext = createContext<DocumentContextValue | null>(null)

/** The document a section sits in. A section outside one is a plain section, registered nowhere. */
export function useDocumentContext() {
  return useContext(DocumentContext)
}
