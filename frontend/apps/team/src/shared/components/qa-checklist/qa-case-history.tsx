import { RotateCcw } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Badge, Text } from '@blacksmith/ui-kit'
import type { QaCaseMark } from '@blacksmith/api'
import { QaEvidenceList } from './qa-evidence-list'
import { QaMarker } from './qa-marker'
import { QaResultMark } from './qa-result-mark'
import { QaWhen } from './qa-when'

const SAID: Record<QaCaseMark['result'], string> = {
  passed: 'passed it',
  failed: 'failed it',
  untested: 'cleared the result',
}

/**
 * Every time the case was marked, newest first, with who and when. A new QA
 * round clearing the results is an entry too, so an older pass never reads as
 * standing. The first entry is where the case stands now, and says so.
 */
export function QaCaseHistory({ marks }: { marks: readonly QaCaseMark[] }) {
  if (marks.length === 0) {
    return (
      <Text fontSize="12.5px" color="ink.muted">
        Nobody has run this case yet.
      </Text>
    )
  }

  return (
    <Flex direction="column">
      {marks.map((mark, index) => (
        <Flex key={mark.id} gap="sm" align="stretch" opacity={index === 0 ? 1 : 0.75}>
          <Flex direction="column" align="center" flexShrink={0} pt="2px">
            {mark.cleared_by_round ? (
              <Box color="ink.faint">
                <RotateCcw size={16} aria-hidden />
              </Box>
            ) : (
              <QaResultMark result={mark.result} />
            )}
            {index < marks.length - 1 && <Box w="1px" flex={1} minH="10px" mt="xs" bg="border.subtle" />}
          </Flex>
          <Flex direction="column" gap="xs" flex={1} minW={0} pb={index < marks.length - 1 ? 'md' : 0}>
            <Flex align="center" gap="xs" wrap="wrap">
              <Text fontSize="12.5px" color="ink.muted">
                {mark.cleared_by_round ? (
                  'A new QA round cleared the result'
                ) : mark.marked_by || mark.marked_by_agent_slug ? (
                  <>
                    <QaMarker person={mark.marked_by} agentSlug={mark.marked_by_agent_slug} linked />{' '}
                    {SAID[mark.result]}
                  </>
                ) : (
                  `Marked ${mark.result}`
                )}
              </Text>
              {index === 0 && <Badge intent="neutral">Latest</Badge>}
            </Flex>
            <QaWhen at={mark.created_at} />
            {/* The standing result's note and files are shown above it, in full: not again here. */}
            {index > 0 && mark.note && (
              <Text fontSize="12.5px" color={mark.result === 'failed' ? 'danger' : 'ink.muted'} lineHeight="1.55">
                {mark.note}
              </Text>
            )}
            {index > 0 && mark.evidence.length > 0 && <QaEvidenceList evidence={mark.evidence} />}
          </Flex>
        </Flex>
      ))}
    </Flex>
  )
}
