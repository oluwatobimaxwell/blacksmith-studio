import { VStack } from '@chakra-ui/react'
import { RecordFrame } from '@blacksmith/ui-kit'
import { AddQaCaseDialog, QaCaseList } from '@/shared/components/qa-checklist'
import { useTestCaseDrawer } from '../../hooks/use-test-case-drawer'
import { useTestCasesPage } from '../../hooks/use-test-cases-page'
import { TestCaseDrawer } from './test-case-drawer'
import { TestCasesEmpty } from './test-cases-empty'
import { TestCasesHead } from './test-cases-head'

/** The Test cases page: how far the ticket's or the chat's cases have got, then the cases, each opening whole in a
 *  drawer over the page; adding them, by the QA engineer or by hand in a dialog, from the head, or from the empty page
 *  before there are any. */
export function TestCasesView() {
  const page = useTestCasesPage()
  const { qa } = page
  const drawer = useTestCaseDrawer(qa.target)
  return (
    <>
      {page.isEmpty ? (
        <TestCasesEmpty page={page} />
      ) : (
        <VStack align="stretch" spacing="lg" py="lg">
          <TestCasesHead page={page} />
          <RecordFrame bg="surface.paper">
            <QaCaseList
              target={qa.target}
              cases={qa.cases}
              canMark={qa.canMark}
              canAdd={false}
              selectedCaseId={drawer.caseId}
              onSelectCase={drawer.open}
            />
          </RecordFrame>
        </VStack>
      )}
      <AddQaCaseDialog target={qa.target} isOpen={page.isWriting} onClose={page.stopWriting} />
      <TestCaseDrawer target={qa.target} caseId={drawer.caseId} onOpenCase={drawer.open} onClose={drawer.close} />
    </>
  )
}
