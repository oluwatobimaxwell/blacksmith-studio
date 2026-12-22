import { CheckCheck, Shapes } from 'lucide-react'
import { PageEmpty } from '../../../page-empty'
import { artifactMark } from '../../utils'
import { useDocWords } from '../../words'

interface Props {
  onlyUnread: boolean
  /** The one type shown, when the list is down to it. */
  type?: string
  isFramed?: boolean
}

/** The list narrowed to something it has none of: nothing unread, or nothing of the type picked. */
export function DocsNarrowedEmpty({ onlyUnread, type, isFramed }: Props) {
  const words = useDocWords()
  if (type) {
    const plural = artifactMark(type).plural.toLowerCase()
    return (
      <PageEmpty
        isFramed={isFramed}
        icon={<Shapes />}
        title={onlyUnread ? `No unread ${plural}` : `No ${plural} yet`}
        description={`Pick another type to see the rest of the project's ${words.docs}.`}
      />
    )
  }
  return (
    <PageEmpty
      isFramed={isFramed}
      icon={<CheckCheck />}
      title="All caught up"
      description={`You have read every ${words.doc}. New and changed ones show here until you open them.`}
    />
  )
}
