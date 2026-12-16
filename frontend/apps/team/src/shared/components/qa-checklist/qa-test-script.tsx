import { CircleCheck, MapPin } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { QaCase } from '@blacksmith/api'
import { QaCardLabel } from './qa-card-label'
import { QaStepsList } from './qa-steps-list'
import { qaSteps } from './utils'

/** How to run a case, as one card read top to bottom: where to start, the steps, then what should happen. */
export function QaTestScript({ qaCase }: { qaCase: QaCase }) {
  const steps = qaSteps(qaCase.steps)
  if (!qaCase.where && steps.length === 0 && !qaCase.expected) return null

  return (
    <Flex
      direction="column"
      borderRadius="lg"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface.paper"
      overflow="hidden"
    >
      <Flex direction="column" gap="md" p="md">
        <Text variant="eyebrow" color="ink.faint">
          How to test it
        </Text>
        {qaCase.where && (
          <Flex align="center" gap="xs" minW={0}>
            <Box color="ink.faint" flexShrink={0}>
              <MapPin size={13} aria-hidden />
            </Box>
            <Text fontSize="12px" color="ink.muted" flexShrink={0}>
              Start at
            </Text>
            <Text
              fontSize="12px"
              fontFamily="mono"
              color="ink"
              px="xs"
              borderRadius="sm"
              bg="surface.raised"
              noOfLines={1}
              wordBreak="break-all"
            >
              {qaCase.where}
            </Text>
          </Flex>
        )}
        {steps.length > 0 && <QaStepsList steps={steps} />}
      </Flex>
      {qaCase.expected && (
        <Flex direction="column" gap="xs" p="md" bg="success.soft" borderTopWidth="1px" borderColor="success.line">
          <QaCardLabel icon={CircleCheck} label="What should happen" tone="success" />
          <Text fontSize="13px" lineHeight="1.6" color="ink" whiteSpace="pre-wrap">
            {qaCase.expected}
          </Text>
        </Flex>
      )}
    </Flex>
  )
}
