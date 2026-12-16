import { FileCode2, FileText, ScrollText, type LucideIcon } from 'lucide-react'
import type { ConversationReference } from '../types'

/** The tile each kind of reference shows: a doc, a file in the repository, or lines of a log. */
export const REFERENCE_ICONS: Record<ConversationReference['kind'], LucideIcon> = {
  doc: FileText,
  code: FileCode2,
  log: ScrollText,
}
