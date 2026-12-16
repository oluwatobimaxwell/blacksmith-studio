import { History } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { LabelChip, Text } from '@blacksmith/ui-kit'
import type { QaCase } from '@blacksmith/api'
import { QaTestScript } from './qa-test-script'

/** The case being marked, in full: what it is, then how it is run and what should happen. */
export function QaCaseSummary({ qaCase }: { qaCase: QaCase }) {
  return (
    <Flex direction="column" gap="md">
      <Flex direction="column" gap="sm">
        {qaCase.kind === 'regression' && (
          <LabelChip size="sm" leading={<History size={11} aria-hidden />} alignSelf="flex-start">
            Regression check
          </LabelChip>
        )}
        <Text fontSize="18px" fontWeight={600} lineHeight="1.4" color="ink">
          {qaCase.title}
        </Text>
      </Flex>
      <QaTestScript qaCase={qaCase} />
    </Flex>
  )
}
