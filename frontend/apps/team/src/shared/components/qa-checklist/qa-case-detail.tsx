import { Flex } from '@chakra-ui/react'
import type { QaCaseRecord } from '@blacksmith/api'
import { FoldingGroup } from '@blacksmith/common/folding-group'
import { QaCaseContext } from './qa-case-context'
import { QaCaseHeader } from './qa-case-header'
import { QaCaseHistory } from './qa-case-history'
import { QaFailure } from './qa-failure'
import { QaProof } from './qa-proof'
import { QaTestScript } from './qa-test-script'
import { QaVerdict } from './qa-verdict'
import { useQaCaseActions } from './hooks/use-qa-case-actions'
import type { ChatTarget } from '@/api/hooks/chat'

/** One test case in full, on the page: the decision first, then what went wrong or the proof it works, how to run it,
 *  and folded under those, every time it was marked and why it is on the list. */
export function QaCaseDetail({ target, qaCase }: { target: ChatTarget; qaCase: QaCaseRecord }) {
  const actions = useQaCaseActions(target)

  return (
    <Flex direction="column" gap="xl">
      <QaCaseHeader qaCase={qaCase} />
      {qaCase.can_mark && <QaVerdict actions={actions} qaCase={qaCase} />}
      {qaCase.result === 'failed' && <QaFailure actions={actions} qaCase={qaCase} />}
      {qaCase.result === 'passed' && <QaProof actions={actions} qaCase={qaCase} />}
      <QaTestScript qaCase={qaCase} />
      <FoldingGroup label="History" count={qaCase.marks.length || undefined} isOnPage defaultIsOpen={false}>
        <QaCaseHistory marks={qaCase.marks} />
      </FoldingGroup>
      <QaCaseContext qaCase={qaCase} />
    </Flex>
  )
}
