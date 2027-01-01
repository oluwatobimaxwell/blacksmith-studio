import { CircleCheck, CircleX, MousePointerClick } from 'lucide-react'
import { AttachmentRow, ChatStep } from '@blacksmith/ui-kit'
import { TestCaseDrawer } from '../../../qa/components/tests/test-case-drawer'
import type { TestCaseRun } from '../../hooks/use-test-case-run'
import { testCaseRunLine } from '../../utils/test-case-run-line'
import { OpenCaseAction } from './open-case-action'
import { PreviewTryRows } from './preview-try-rows'
import { TestingRefusal } from './testing-refusal'

interface Props {
  run: TestCaseRun
}

/** A test case as the tester works on it, as one line however many times it tries it: its title, how it went and how
 *  it stands; opened, the page it is on, the screenshots kept with it, or why it could not. Its case opens in a drawer
 *  over the chat. */
export function TestCaseCard({ run }: Props) {
  const { latest, mark, shots, drawer } = run
  return (
    <>
      <ChatStep
        icon={mark ? (run.isFailed ? CircleX : CircleCheck) : MousePointerClick}
        title={run.testedCase?.title ?? 'A test case'}
        detail={testCaseRunLine(run)}
        isLive={!mark && Boolean(latest?.isWaiting)}
        standing={run.status}
        actions={run.openCase && <OpenCaseAction onOpen={run.openCase} />}
      >
        {!mark && latest?.answer?.ok && latest.answer.address && <PreviewTryRows answer={latest.answer} />}
        {shots.length > 0 && <AttachmentRow attachments={shots} />}
        {run.refusal && <TestingRefusal text={run.refusal} />}
      </ChatStep>
      <TestCaseDrawer
        target={run.target}
        caseId={drawer.caseId}
        onOpenCase={drawer.openCase}
        onClose={drawer.closeCase}
      />
    </>
  )
}
