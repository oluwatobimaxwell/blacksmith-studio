import { BookOpen } from 'lucide-react'
import { PageEmpty } from '../../../page-empty'
import { DocsActions } from '../actions/docs-actions'
import { useDocWords } from '../../words'

interface Props {
  onNew: () => void
  /** Keeps picked files as docs. Without it, the empty page offers writing one only. */
  onUpload?: (files: File[], onDone: (isIn: boolean) => void) => void
  isUploading?: boolean
  /** Inside the list's own frame rather than on the page. */
  isFramed?: boolean
}

/** No docs yet: who writes them, and the way to add the first. */
export function DocsEmptyState({ onNew, onUpload, isUploading = false, isFramed = false }: Props) {
  const words = useDocWords()
  return (
    <PageEmpty
      isFramed={isFramed}
      icon={<BookOpen />}
      title="Nothing written yet"
      description={
        onUpload
          ? 'What you are building, how, and why, for your colleagues to read and your AI teammates to work from. Write one, or upload the specs you already have.'
          : `Your EM and PM draft the executive summary, goals, plan and the rest as the project takes shape, and you can add your own ${words.docs} any time.`
      }
      action={
        <DocsActions
          variant="primary"
          label={`New ${words.document}`}
          onNew={onNew}
          onUpload={onUpload}
          isUploading={isUploading}
        />
      }
    />
  )
}
