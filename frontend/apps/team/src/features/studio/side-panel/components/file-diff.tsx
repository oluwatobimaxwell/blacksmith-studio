import { FileQuestion } from 'lucide-react'
import { EmptyState, Skeleton } from '@blacksmith/ui-kit'
import type { ReviewFinding } from '@blacksmith/api'
import { DiffFile } from '@blacksmith/common'
import { useChangedFile } from '../hooks/use-changed-file'
import { isEmptyFile } from '../utils/is-empty-file'
import { type StudioBranch } from '../../utils/studio-branch'
import { EmptyFile } from './empty-file'

interface Props {
  work: StudioBranch
  path: string | null | undefined
  /** Drawn on their lines. Every note on the file when left out. */
  notes?: readonly ReviewFinding[]
}

/** A file as the ticket's or the chat's branch has it now, or why it cannot be shown. */
export function FileDiff({ work, path, notes }: Props) {
  const changed = useChangedFile(work, path)

  if (changed.isLoading) return <Skeleton height="160px" borderRadius="md" />
  if (!changed.file) {
    return (
      <EmptyState
        icon={<FileQuestion size={20} aria-hidden />}
        title="This change can’t be shown"
        description={
          changed.isCutShort
            ? 'This step kept its path cut short, from before paths were kept whole, so the file can’t be found.'
            : 'The file isn’t on the branch yet, or on a pull request.'
        }
      />
    )
  }
  if (isEmptyFile(changed.file)) return <EmptyFile />
  return <DiffFile file={changed.file} notes={notes ?? changed.notes} />
}
