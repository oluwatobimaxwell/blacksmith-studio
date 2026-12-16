import { ScrollText } from 'lucide-react'
import { Text } from '@blacksmith/ui-kit'
import type { LogSnippet } from '@blacksmith/common/log-snippet'
import { ComposerChip } from './composer-chip'

interface Props {
  snippet: LogSnippet
  onRemove: () => void
}

/** Log lines waiting to go with the next message: which log and lines, and of what on hover. */
export function LogChip({ snippet, onRemove }: Props) {
  const name = `${snippet.title} · ${snippet.range}`
  return (
    <ComposerChip tooltip={`${name}, ${snippet.where}`} onRemove={onRemove} removeLabel={`Remove ${name}`}>
      <ScrollText size={12} aria-hidden />
      <Text as="span" className="chip-name" fontSize="12px" color="ink" noOfLines={1} minW={0}>
        {name}
      </Text>
    </ComposerChip>
  )
}
