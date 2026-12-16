import { VStack } from '@chakra-ui/react'
import { Flex, Heading, Text } from '@blacksmith/ui-kit'
import { QaProgressBar, qaTally } from '@/shared/components/qa-checklist'
import type { TestCasesPage } from '../../hooks/use-test-cases-page'
import { AddTestCasesMenu } from './add-test-cases-menu'

/** Over the checklist: how far the cases have got, in words and a bar, and adding more either way. */
export function TestCasesHead({ page }: { page: TestCasesPage }) {
  const { qa } = page
  return (
    <VStack align="stretch" spacing="md">
      <Flex align="flex-end" justify="space-between" gap="md" wrap="wrap">
        <VStack align="flex-start" spacing="2px" minW={0}>
          <Heading size="md" color="ink">
            Test cases
          </Heading>
          <Text fontSize="13px" color="ink.muted" sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {qaTally(qa.progress)}
          </Text>
        </VStack>
        {qa.canMark && <AddTestCasesMenu qaName={qa.qaName} onAsk={page.askQa} onWrite={page.write} />}
      </Flex>
      <QaProgressBar progress={qa.progress} h="8px" />
    </VStack>
  )
}
