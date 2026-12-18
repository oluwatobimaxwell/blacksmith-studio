import { TicketLine } from '../../tickets/components/ticket-line'
import type { MentionItem } from '../utils/mention-items'
import { ArtifactLine } from './artifact-line'
import { FilePickerRow } from './file-picker-row'

interface Props {
  item: MentionItem
  /** The codebase folder listed, offered whole. */
  folder: string
}

/** One thing in the `@` search, drawn as its own picker draws it. */
export function MentionLine({ item, folder }: Props) {
  if (item.kind === 'code') return <FilePickerRow item={item.reference} isCurrent={item.reference.path === folder} />
  if (item.kind === 'ticket') return <TicketLine task={item.task} />
  return <ArtifactLine doc={item.doc} />
}
