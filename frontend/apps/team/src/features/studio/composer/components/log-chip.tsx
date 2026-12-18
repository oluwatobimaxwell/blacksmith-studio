import { ScrollText } from 'lucide-react'
import { AttachmentCard, IconTile } from '@blacksmith/ui-kit'
import type { LogSnippet } from '@blacksmith/common/log-snippet'

interface Props {
  snippet: LogSnippet
  onRemove: () => void
}

/** Log lines waiting to go with the next message: which log and lines, and of what on hover. */
export function LogChip({ snippet, onRemove }: Props) {
  const name = `${snippet.title} · ${snippet.range}`
  return (
    <AttachmentCard
      mark={<IconTile icon={ScrollText} />}
      title={snippet.title}
      meta={`Log, ${snippet.range}`}
      tooltip={`${name}, ${snippet.where}`}
      onRemove={onRemove}
      removeLabel={`Remove ${name}`}
    />
  )
}
