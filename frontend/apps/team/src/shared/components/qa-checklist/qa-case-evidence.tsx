import { AttachmentRow } from '@blacksmith/ui-kit'
import type { QaCaseRecord } from '@blacksmith/api'
import { storedFileAttachment } from '@blacksmith/common/utils'
import type { QaCaseActions } from './hooks/use-qa-case-actions'

/** The files behind the case's standing result, as the chat shows them: a row of thumbnails, the rest counted on the
 *  last, opening in a viewer that steps through them all. While the case can still be marked, the viewer takes the open
 *  file back off. */
export function QaCaseEvidence({ actions, qaCase }: { actions: QaCaseActions; qaCase: QaCaseRecord }) {
  return (
    <AttachmentRow
      attachments={qaCase.evidence.map(storedFileAttachment)}
      onRemove={qaCase.can_mark ? (file) => actions.dropEvidence(qaCase.id, file.id) : undefined}
      isRemoving={actions.isDropping}
    />
  )
}
