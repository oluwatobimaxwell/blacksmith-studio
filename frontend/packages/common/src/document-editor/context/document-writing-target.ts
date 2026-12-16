import { createContext, useContext } from 'react'
import type { SetupTarget } from '../../tool-cards'
import type { DocumentWrite } from '../types'

/** Where an assistant's writing goes: the document beside their thread. A write is put in once, and only when it is
 *  newer than the last save, so the thread's history never overwrites a saved document. While a write is under way,
 *  the document marks the section it is for. */
export interface DocumentWritingTarget extends SetupTarget<DocumentWrite> {
  startWriting: (callId: string, section: string) => void
  stopWriting: (callId: string) => void
}

export const DocumentWritingTargetContext = createContext<DocumentWritingTarget | null>(null)

export function useDocumentWritingTarget(): DocumentWritingTarget | null {
  return useContext(DocumentWritingTargetContext)
}
