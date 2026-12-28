import { FoldingGroup } from '@blacksmith/common/folding-group'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { QaCase } from '@blacksmith/api'
import { QaStepsList } from './qa-steps-list'
import { qaSteps } from './utils'

/** How to run a case, read top to bottom on the page: where to start, the steps, then what should happen. */
export function QaTestScript({ qaCase }: { qaCase: QaCase }) {
  const steps = qaSteps(qaCase.steps)
  if (!qaCase.where && steps.length === 0 && !qaCase.expected) return null

  return (
    <FoldingGroup label="How to test it" isOnPage>
      <Flex direction="column" gap="md">
        {qaCase.where && (
          <Text fontSize="14px" color="ink.muted">
            Start at{' '}
            <Text as="span" fontFamily="mono" fontSize="13px" color="ink" wordBreak="break-all">
              {qaCase.where}
            </Text>
          </Text>
        )}
        {steps.length > 0 && <QaStepsList steps={steps} />}
        {qaCase.expected && (
          <Flex direction="column" gap="2px">
            <Text fontSize="14px" color="ink.muted">
              What should happen
            </Text>
            <Text fontSize="14px" lineHeight="1.6" color="ink" whiteSpace="pre-wrap">
              {qaCase.expected}
            </Text>
          </Flex>
        )}
      </Flex>
    </FoldingGroup>
  )
}
