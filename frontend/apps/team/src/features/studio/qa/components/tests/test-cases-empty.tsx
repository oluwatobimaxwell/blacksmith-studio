import { ClipboardCheck } from 'lucide-react'
import { EmptyState } from '@blacksmith/ui-kit'
import type { TestCasesPage } from '../../hooks/use-test-cases-page'
import { AddTestCasesMenu } from './add-test-cases-menu'

/** No cases yet: what they are for, and adding the first either way. */
export function TestCasesEmpty({ page }: { page: TestCasesPage }) {
  const { qa } = page
  return (
    <EmptyState
      flex={1}
      justify="center"
      icon={<ClipboardCheck size={22} aria-hidden />}
      title="No test cases yet"
      description={`Each case is a check someone runs on the change before it merges. ${qa.qaName} can write them from the change, or you can write your own.`}
      action={
        qa.canMark && <AddTestCasesMenu qaName={qa.qaName} onAsk={page.askQa} onWrite={page.write} variant="primary" />
      }
    />
  )
}
