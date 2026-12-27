import { FoldingGroup } from '@blacksmith/common/folding-group'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { QaCaseRecord } from '@blacksmith/api'
import type { QaCaseActions } from './hooks/use-qa-case-actions'
import { QaCaseEvidence } from './qa-case-evidence'

/** A failed case's note and its evidence: what the teammate works from when the work goes back. */
export function QaFailure({ actions, qaCase }: { actions: QaCaseActions; qaCase: QaCaseRecord }) {
  return (
    <FoldingGroup label="What went wrong" isOnPage>
      <Flex direction="column" gap="sm">
        {qaCase.note && (
          <Text fontSize="14px" lineHeight="1.6" color="ink" whiteSpace="pre-wrap">
            {qaCase.note}
          </Text>
        )}
        {qaCase.evidence.length > 0 && <QaCaseEvidence actions={actions} qaCase={qaCase} />}
      </Flex>
    </FoldingGroup>
  )
}
