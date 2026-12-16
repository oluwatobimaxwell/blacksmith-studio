import { CircleX } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { QaCaseRecord } from '@blacksmith/api'
import type { QaCaseActions } from './hooks/use-qa-case-actions'
import { QaCardLabel } from './qa-card-label'
import { QaCaseEvidence } from './qa-case-evidence'

/** A failed case's note and its evidence, in one card: what the teammate works from when the work goes back. */
export function QaFailure({ actions, qaCase }: { actions: QaCaseActions; qaCase: QaCaseRecord }) {
  return (
    <Flex
      direction="column"
      gap="sm"
      p="md"
      borderRadius="lg"
      bg="danger.soft"
      borderWidth="1px"
      borderColor="danger.line"
    >
      <QaCardLabel icon={CircleX} label="What went wrong" tone="danger" />
      {qaCase.note && (
        <Text fontSize="13px" lineHeight="1.6" color="ink" whiteSpace="pre-wrap">
          {qaCase.note}
        </Text>
      )}
      {qaCase.evidence.length > 0 && <QaCaseEvidence actions={actions} qaCase={qaCase} />}
    </Flex>
  )
}
