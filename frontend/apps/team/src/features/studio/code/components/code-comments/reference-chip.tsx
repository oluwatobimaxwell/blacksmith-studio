import { Folder, MessageSquare } from 'lucide-react'
import { FileIcon } from '@blacksmith/common/codebase-explorer'
import { Flex, Text } from '@blacksmith/ui-kit'
import { isFolderPath, lineRangeLabel, type CodeReference } from '../../../composer/utils/code-references'
import { splitPath } from '../../../utils/split-path'
import { ChipOpener } from '../../../composer/components/chip-opener'
import { ComposerChip } from '../../../composer/components/composer-chip'

interface Props {
  reference: CodeReference
  /** Takes it off the message, from the composer. */
  onRemove?: () => void
  /** Opens it in the code. */
  onOpen?: () => void
}

/** A file, folder or run of lines a message points at: its name, the lines, whether something was said about them,
 *  and the whole path on hover. Pressed, it opens in the code. */
export function ReferenceChip({ reference, onRemove, onOpen }: Props) {
  const { name } = splitPath(reference.path)
  const isFolder = isFolderPath(reference)
  const note = reference.kind === 'lines' ? reference.note : ''
  return (
    <ComposerChip
      tooltip={note ? `${reference.path}: ${note}` : reference.path}
      onRemove={onRemove}
      removeLabel={`Remove ${reference.path}`}
    >
      <ChipOpener onOpen={onOpen} label={`Open ${reference.path}`}>
        <Flex flexShrink={0}>{isFolder ? <Folder size={13} aria-hidden /> : <FileIcon name={reference.path} />}</Flex>
        <Text as="span" className="chip-name" fontSize="12px" fontFamily="mono" color="ink" noOfLines={1} minW={0}>
          {isFolder ? `${name}/` : name}
        </Text>
        {reference.kind === 'lines' && (
          <Text as="span" fontSize="11px" fontFamily="mono" color="ink.faint" flexShrink={0}>
            {lineRangeLabel(reference.start, reference.end)}
          </Text>
        )}
        {note && (
          <Flex color="ink.faint" flexShrink={0} aria-label="With a comment">
            <MessageSquare size={11} aria-hidden />
          </Flex>
        )}
      </ChipOpener>
    </ComposerChip>
  )
}
