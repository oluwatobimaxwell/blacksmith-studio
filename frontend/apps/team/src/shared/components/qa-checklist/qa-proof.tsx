import { FoldingGroup } from '@blacksmith/common/folding-group'
import { Text } from '@blacksmith/ui-kit'
import type { QaCaseRecord } from '@blacksmith/api'
import type { QaCaseActions } from './hooks/use-qa-case-actions'
import { QaAddProof } from './qa-add-proof'
import { QaCaseEvidence } from './qa-case-evidence'

/** A passed case's proof: the screenshots or recordings kept with the pass, with the way to add some at the heading's
 *  end. Optional, so having none is one quiet line. */
export function QaProof({ actions, qaCase }: { actions: QaCaseActions; qaCase: QaCaseRecord }) {
  const count = qaCase.evidence.length
  if (count === 0 && !qaCase.can_mark) return null

  return (
    <FoldingGroup
      label="Proof"
      count={count || undefined}
      isOnPage
      action={
        qaCase.can_mark && <QaAddProof actions={actions} qaCase={qaCase} label={count ? 'Add more' : 'Add proof'} />
      }
    >
      {count ? (
        <QaCaseEvidence actions={actions} qaCase={qaCase} />
      ) : (
        <Text fontSize="14px" color="ink.muted">
          No proof yet
        </Text>
      )}
    </FoldingGroup>
  )
}
