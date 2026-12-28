import { RotateCcw } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { AttachmentRow, Text } from '@blacksmith/ui-kit'
import type { QaCaseMark } from '@blacksmith/api'
import { storedFileAttachment } from '@blacksmith/common/utils'
import { QaMarker } from './qa-marker'
import { QaResultMark } from './qa-result-mark'
import { QaWhen } from './qa-when'

const SAID: Record<QaCaseMark['result'], string> = {
  passed: 'passed it',
  failed: 'failed it',
  untested: 'cleared the result',
}

/**
 * Every time the case was marked, newest first, one row each: who did what, and when. A new QA round clearing the
 * results is an entry too, so an older pass never reads as standing. The first row is where the case stands now, its
 * note and files shown above; an older row keeps its own.
 */
export function QaCaseHistory({ marks }: { marks: readonly QaCaseMark[] }) {
  if (marks.length === 0) {
    return (
      <Text fontSize="14px" color="ink.muted">
        Nobody has run this case yet.
      </Text>
    )
  }

  return (
    <Flex direction="column" gap="md">
      {marks.map((mark, index) => (
        <Flex key={mark.id} gap="sm" align="flex-start">
          <Box pt="2px" flexShrink={0}>
            {mark.cleared_by_round ? (
              <Box color="ink.faint">
                <RotateCcw size={16} aria-hidden />
              </Box>
            ) : (
              <QaResultMark result={mark.result} />
            )}
          </Box>
          <Flex direction="column" gap="xs" flex={1} minW={0}>
            <Text fontSize="14px" color="ink">
              {mark.cleared_by_round ? (
                'A new QA round cleared the result'
              ) : mark.marked_by || mark.marked_by_agent_slug ? (
                <>
                  <QaMarker person={mark.marked_by} agentSlug={mark.marked_by_agent_slug} linked /> {SAID[mark.result]}
                </>
              ) : (
                `Marked ${mark.result}`
              )}{' '}
              <Text as="span" color="ink.faint">
                · <QaWhen at={mark.created_at} isInline />
              </Text>
            </Text>
            {index > 0 && mark.note && (
              <Text fontSize="14px" color="ink.muted" lineHeight="1.6">
                {mark.note}
              </Text>
            )}
            {index > 0 && mark.evidence.length > 0 && (
              <AttachmentRow attachments={mark.evidence.map(storedFileAttachment)} />
            )}
          </Flex>
        </Flex>
      ))}
    </Flex>
  )
}
