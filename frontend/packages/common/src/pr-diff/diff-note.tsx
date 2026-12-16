import { Flex } from '@chakra-ui/react'
import { Badge, Text, useTextStyle } from '@blacksmith/ui-kit'
import type { ReviewFinding } from '@blacksmith/api'
import { Severity } from '../review/severity'
import { InlineCodeText } from './inline-code-text'

interface Props {
  finding: ReviewFinding
}

/** One thing the reviewer found, where they found it: what is wrong, when it bites, and why. */
export function DiffNote({ finding }: Props) {
  const severity = Severity.describe(finding.severity ?? '')
  const summaryStyle = useTextStyle('noteSummary')

  return (
    <Flex direction="column" gap="xs" fontFamily="body" whiteSpace="normal">
      <Flex align="center" gap="sm">
        <Badge intent={severity.intent}>{severity.label}</Badge>
        <Text fontSize="13px" fontWeight={600} color="ink" lineHeight="1.5" sx={summaryStyle}>
          <InlineCodeText>{finding.summary ?? ''}</InlineCodeText>
        </Text>
      </Flex>
      {finding.failure_scenario && (
        <Text fontSize="12.5px" color="ink.muted" lineHeight="1.6">
          <InlineCodeText>{finding.failure_scenario}</InlineCodeText>
        </Text>
      )}
      {finding.things_to_learn && (
        <Text fontSize="12.5px" color="ink.muted" lineHeight="1.6">
          <Text as="span" fontWeight={600} color="ink.subtle">
            Why:{' '}
          </Text>
          <InlineCodeText>{finding.things_to_learn}</InlineCodeText>
        </Text>
      )}
    </Flex>
  )
}
