import { FileCode2 } from 'lucide-react'
import { EmptyState } from '@blacksmith/ui-kit'

/** A file that was created empty. */
export function EmptyFile() {
  return (
    <EmptyState
      icon={<FileCode2 size={20} aria-hidden />}
      title="An empty file"
      description="It was created with nothing in it yet."
    />
  )
}
