import { ShieldAlert } from 'lucide-react'
import pluralize from 'pluralize'
import { AttachmentCard, IconTile } from '@blacksmith/ui-kit'
import type { ThreatRef } from '@/features/security/utils'

interface Props {
  threat: ThreatRef
  onRemove: () => void
  /** Opens it in the Security center's drawer. */
  onOpen: () => void
}

/** A threat from the Security center waiting to go with the next message: how bad, what it is, and where. Pressed, it
 *  opens in the Security center's drawer. */
export function ThreatChip({ threat, onRemove, onOpen }: Props) {
  const count = threat.findingIds.length
  return (
    <AttachmentCard
      mark={<IconTile icon={ShieldAlert} color={threat.color} />}
      title={threat.title}
      meta={`${threat.severity} · ${threat.where}`}
      tooltip={`${threat.title} in ${threat.where}${count > 1 ? `, ${pluralize('issue', count, true)}` : ''}`}
      onOpen={onOpen}
      openLabel={`Open threat ${threat.title}`}
      onRemove={onRemove}
      removeLabel={`Remove threat ${threat.title}`}
    />
  )
}
