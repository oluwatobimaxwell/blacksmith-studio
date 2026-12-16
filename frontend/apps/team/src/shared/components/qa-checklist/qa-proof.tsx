import { ImagePlus, Images } from 'lucide-react'
import { EmptyStateIcon, Flex, Text } from '@blacksmith/ui-kit'
import type { QaCaseRecord } from '@blacksmith/api'
import { PanelSection } from '@/shared/components/panel-section'
import type { QaCaseActions } from './hooks/use-qa-case-actions'
import { QaAddProof } from './qa-add-proof'
import { QaCaseEvidence } from './qa-case-evidence'

/** A passed case's proof: the screenshots or recordings kept with the pass, or, while there are none, an invitation
 *  to add some. Optional, so the empty state asks without nagging. */
export function QaProof({ actions, qaCase }: { actions: QaCaseActions; qaCase: QaCaseRecord }) {
  const hasProof = qaCase.evidence.length > 0
  if (!hasProof && !qaCase.can_mark) return null

  return (
    <PanelSection label="Proof">
      {hasProof ? (
        <Flex direction="column" gap="sm">
          <QaCaseEvidence actions={actions} qaCase={qaCase} />
          {qaCase.can_mark && (
            <Flex>
              <QaAddProof actions={actions} qaCase={qaCase} label="Add more" />
            </Flex>
          )}
        </Flex>
      ) : (
        <Flex
          direction="column"
          align="center"
          gap="sm"
          px="lg"
          py="lg"
          textAlign="center"
          borderRadius="lg"
          borderWidth="1px"
          borderStyle="dashed"
          borderColor="border.strong"
          bg="surface.paper"
        >
          <EmptyStateIcon size="sm">
            <Images />
          </EmptyStateIcon>
          <Flex direction="column" gap="2px">
            <Text fontSize="13px" fontWeight={500} color="ink">
              No proof yet
            </Text>
            <Text fontSize="12px" color="ink.muted" maxW="260px">
              A screenshot or recording of it working shows anyone reading later what you saw.
            </Text>
          </Flex>
          <QaAddProof actions={actions} qaCase={qaCase} label="Add proof" icon={ImagePlus} />
        </Flex>
      )}
    </PanelSection>
  )
}
