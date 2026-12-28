import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { QaCase } from '@blacksmith/api'
import { StatusPill } from '@blacksmith/common/previews'
import { PersonLink } from '@/shared/components/person-link'
import { QA_RESULT_STATUS } from './utils'

/** The case's title, then one grey line: how it stands, a regression check if it is one, and who wrote it. */
export function QaCaseHeader({ qaCase }: { qaCase: QaCase }) {
  return (
    <Flex direction="column" gap="xs">
      <Text fontSize="16px" fontWeight={600} lineHeight="1.4" color="ink">
        {qaCase.title}
      </Text>
      <Flex align="center" gap="xs" wrap="wrap" fontSize="13px" color="ink.muted">
        <StatusPill status={QA_RESULT_STATUS[qaCase.result]} isPlain />
        {qaCase.kind === 'regression' && <Text as="span">· Regression check</Text>}
        <Text as="span">
          ·{' '}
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
    </Flex>
  )
}
