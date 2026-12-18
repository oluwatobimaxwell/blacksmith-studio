import { AttachmentCard } from '@blacksmith/ui-kit'
import { isFolderPath, type CodeReference } from '../../../composer/utils/code-references'
import { referenceDetail } from '../../../composer/utils/reference-detail'
import { splitPath } from '../../../utils/split-path'
import { CodePathMark } from './code-path-mark'

interface Props {
  reference: CodeReference
  /** Takes it off the message, from the composer. */
  onRemove?: () => void
  /** Opens it in the code. */
  onOpen?: () => void
}

/** A file, folder or run of lines a message points at: its name, the lines and whether something was said about them,
 *  and the whole path on hover. Pressed, it opens in the code. */
export function ReferenceChip({ reference, onRemove, onOpen }: Props) {
  const { name } = splitPath(reference.path)
  const isFolder = isFolderPath(reference)
  const note = reference.kind === 'lines' ? reference.note : ''
  return (
    <AttachmentCard
      mark={<CodePathMark path={reference.path} isFolder={isFolder} />}
      title={isFolder ? `${name}/` : name}
      meta={referenceDetail(reference)}
      tooltip={note ? `${reference.path}: ${note}` : reference.path}
      onOpen={onOpen}
      openLabel={`Open ${reference.path}`}
      onRemove={onRemove}
      removeLabel={`Remove ${reference.path}`}
    />
  )
}
