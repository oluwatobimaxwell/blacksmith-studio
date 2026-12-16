import { Flex } from '@chakra-ui/react'
import type { QaCaseRecord } from '@blacksmith/api'
import { PanelSection } from '@/shared/components/panel-section'
import { QaCaseContext } from './qa-case-context'
import { QaCaseHeader } from './qa-case-header'
import { QaCaseHistory } from './qa-case-history'
import { QaFailure } from './qa-failure'
import { QaProof } from './qa-proof'
import { QaTestScript } from './qa-test-script'
import { QaVerdict } from './qa-verdict'
import { useQaCaseActions } from './hooks/use-qa-case-actions'
import type { ChatTarget } from '@/api/hooks/chat'

/** One test case in full: the decision first, then what went wrong or the proof it works, how to run it, every time
 *  it was marked, and why. */
export function QaCaseDetail({ target, qaCase }: { target: ChatTarget; qaCase: QaCaseRecord }) {
  const actions = useQaCaseActions(target)

  return (
    <Flex direction="column" gap="lg">
      <QaCaseHeader qaCase={qaCase} />
      {qaCase.can_mark && <QaVerdict actions={actions} qaCase={qaCase} />}
      {qaCase.result === 'failed' && <QaFailure actions={actions} qaCase={qaCase} />}
      {qaCase.result === 'passed' && <QaProof actions={actions} qaCase={qaCase} />}
      <QaTestScript qaCase={qaCase} />
      <PanelSection label="History">
        <QaCaseHistory marks={qaCase.marks} />
      </PanelSection>
      <QaCaseContext qaCase={qaCase} />
    </Flex>
  )
}
