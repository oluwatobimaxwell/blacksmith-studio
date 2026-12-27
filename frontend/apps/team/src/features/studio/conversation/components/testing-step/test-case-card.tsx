import { CircleCheck, CircleX, MousePointerClick } from 'lucide-react'
import { AttachmentRow, ChatCard, ChatCardRow, ChatCardStatus } from '@blacksmith/ui-kit'
import { TestCaseDrawer } from '../../../qa/components/tests/test-case-drawer'
import type { TestCaseRun } from '../../hooks/use-test-case-run'
import { testCaseRunLine } from '../../utils/test-case-run-line'
import { OpenCaseAction } from './open-case-action'
import { PreviewTryRows } from './preview-try-rows'
import { TestingRefusal } from './testing-refusal'

interface Props {
  run: TestCaseRun
}

/** A test case as the tester works on it, in one card however many times it tries it: while it tries, the page it is
 *  on and the screenshot; once marked, the result, the note and the screenshots kept with it. Its case opens in a
 *  drawer over the chat. */
export function TestCaseCard({ run }: Props) {
  const { latest, mark, shots, drawer } = run
  return (
    <>
      <ChatCard
        icon={mark ? (run.isFailed ? CircleX : CircleCheck) : MousePointerClick}
        title={run.testedCase?.title ?? 'A test case'}
        description={testCaseRunLine(run)}
        status={run.status && <ChatCardStatus {...run.status} />}
        footer={run.openCase && <OpenCaseAction onOpen={run.openCase} />}
      >
        {!mark && latest && <PreviewTryRows answer={latest.answer} isWaiting={latest.isWaiting} />}
        {shots.length > 0 && (
          <ChatCardRow>
            <AttachmentRow attachments={shots} />
          </ChatCardRow>
        )}
        {run.refusal && <TestingRefusal text={run.refusal} />}
      </ChatCard>
      <TestCaseDrawer
        target={run.target}
        caseId={drawer.caseId}
        onOpenCase={drawer.openCase}
        onClose={drawer.closeCase}
      />
    </>
  )
}
