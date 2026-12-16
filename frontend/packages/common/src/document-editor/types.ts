import type { ReactNode } from 'react'
import type { ChatView } from '../chat-view'

/** One section as the outline lists it. */
export interface DocumentOutlineItem {
  /** The id its `DocumentSection` carries. */
  id: string
  label: string
  /** A short count or state beside the label, such as how many tasks. */
  hint?: ReactNode
  /** The section is written; the outline shows it filled in. */
  isComplete?: boolean
  /** Something in the section needs fixing. */
  hasError?: boolean
}

/** Where the document stands against what is saved. */
export type DocumentSaveState = 'saved' | 'unsaved' | 'saving' | 'error'

/** Someone writing in the document right now, and where. */
export interface DocumentPresence {
  /** The section they are in, or `heading` for the title and what sits under it. */
  sectionId: string
  /** "Adaeze is writing…" */
  label: string
  avatar?: ReactNode
}

/** Who writes in a document beside the person, as the page shows them. */
export interface DocumentWriter {
  name: string
  avatarUrl?: string
}

/** One part of a document as an assistant's writing tool wrote it: the tool, where on the page it lands (`heading`
 *  for the title and what sits under it, or a section's id), the editor it was written for, when it was written on the
 *  server's clock, and what it wrote. */
export interface DocumentWrite<S extends string = string> {
  tool: string
  section: S
  view: ChatView | null
  written_at: string
}

/** One of an assistant's writing tools: where it lands, and what its card says while it is under way. */
export interface DocumentWriteToolCopy {
  section: string
  working: string
}

/** A document's values as an assistant's writing reaches them: read as they stand, and put back with a write in them. */
export interface DocumentValues<V> {
  get: () => V
  put: (next: V) => void
}
