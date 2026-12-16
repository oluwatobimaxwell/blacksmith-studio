import { FileCode2, FileText } from 'lucide-react'

/** How an artifact is marked: a file kept in the repository, or one written here. */
export function artifactIcon(doc: { title: string; path?: string }) {
  return doc.path ? FileCode2 : FileText
}
