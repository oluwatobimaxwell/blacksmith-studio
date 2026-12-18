import { File, FileText, Image } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface UploadKind {
  id: string
  label: string
  /** The formats it takes, as the person reads them. */
  detail: string
  icon: LucideIcon
  /** The file picker narrowed to these; none takes any file. */
  accept?: string
}

/** The kinds of file the `+` menu offers to upload, each opening the file picker on its own formats. */
export const UPLOAD_KINDS: readonly UploadKind[] = [
  {
    id: 'photos',
    label: 'Photos',
    detail: 'PNG, JPEG, GIF, WebP',
    icon: Image,
    accept: 'image/png,image/jpeg,image/gif,image/webp',
  },
  {
    id: 'documents',
    label: 'Documents',
    detail: 'PDF, TXT, MD, CSV',
    icon: FileText,
    accept: '.pdf,.txt,.md,.csv,application/pdf,text/plain,text/markdown,text/csv',
  },
  { id: 'any', label: 'Any file', detail: 'Any format', icon: File },
]
