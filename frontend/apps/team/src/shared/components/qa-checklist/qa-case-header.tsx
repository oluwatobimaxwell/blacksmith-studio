import { History } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { Badge, type BadgeIntent, LabelChip, Text } from '@blacksmith/ui-kit'
import type { QaCase, QaCaseResultEnum } from '@blacksmith/api'
import { PersonLink } from '@/shared/components/person-link'

const RESULT: Record<QaCaseResultEnum, { label: string; intent: BadgeIntent }> = {
  untested: { label: 'Not tested', intent: 'neutral' },
  passed: { label: 'Passed', intent: 'success' },
  failed: { label: 'Failed', intent: 'danger' },
}

/** How the case went, what it checks, and who wrote it. */
export function QaCaseHeader({ qaCase }: { qaCase: QaCase }) {
  const result = RESULT[qaCase.result]
  return (
    <Flex direction="column" gap="sm">
      <Flex align="center" gap="xs" wrap="wrap">
        <Badge intent={result.intent}>{result.label}</Badge>
        {qaCase.kind === 'regression' && (
          <LabelChip size="sm" leading={<History size={11} aria-hidden />}>
            Regression check
          </LabelChip>
        )}
      </Flex>
      <Text fontSize="16px" fontWeight={600} lineHeight="1.4" color="ink">
        {qaCase.title}
      </Text>
      <Text fontSize="12px" color="ink.faint">
        {qaCase.source === 'agent' ? (
          'Written by the agent'
        ) : qaCase.added_by ? (
          <>
            Added by <PersonLink person={qaCase.added_by} />
          </>
        ) : (
          'Added by a person on the project'
        )}
      </Text>
    </Flex>
  )
}
