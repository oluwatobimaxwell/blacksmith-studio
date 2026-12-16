import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Divider, ListRow, Text } from '@blacksmith/ui-kit'
import type { ReviewFinding as Finding } from '@blacksmith/api'

interface Props {
  finding: Finding
}

/**
 * One thing the reviewer found, closed until it is wanted.
 *
 * Three parts, and the order is the argument: what is wrong, when it
 * bites, and why. The last one is `things_to_learn`, which is
 * deliberately not the fix — working the fix out from the reason is
 * the part that teaches, and a finding that handed over a patch would
 * be a code change with extra steps.
 *
 * Only the first part is open. All three at once is four paragraphs
 * per finding, and a pass with six of them became a wall somebody
 * scrolled rather than read — the reasoning that earns its length
 * once you have decided a finding matters is what stops you deciding.
 * Where it is and what is wrong is enough to make that call, and the
 * rest is one click away and folds back.
 */
export function ReviewFinding({ finding }: Props) {
  const [isOpen, setOpen] = useState(false)
  const line = (finding.line ?? 0) > 0 ? `:${finding.line}` : ''
  const hasMore = !!(finding.failure_scenario || finding.things_to_learn)

  return (
    <ListRow
      // A finding the reviewer left bare is already fully on screen,
      // and a button that opens nothing is a stop on the tab order
      // that does not repay it.
      as={hasMore ? 'button' : 'div'}
      type={hasMore ? 'button' : undefined}
      isInteractive={hasMore}
      onClick={hasMore ? () => setOpen((open) => !open) : undefined}
      aria-expanded={hasMore ? isOpen : undefined}
      w="100%"
      textAlign="left"
    >
      <Flex align="flex-start" gap="sm">
        <Box flex={1} minW={0}>
          <Text
            fontFamily="mono"
            fontSize="11.5px"
            color="ink.muted"
            mb="xs"
            noOfLines={1}
            title={finding.file || undefined}
          >
            {finding.file ? `${finding.file}${line}` : 'Somewhere in the change'}
          </Text>

          <Text fontSize="13.5px" fontWeight={600} color="ink" lineHeight="1.5" whiteSpace="normal">
            {finding.summary}
          </Text>

          {isOpen && finding.failure_scenario && (
            <Text fontSize="12.5px" color="ink.muted" lineHeight="1.6" mt="sm" whiteSpace="normal">
              {finding.failure_scenario}
            </Text>
          )}

          {isOpen && finding.things_to_learn && (
            <>
              <Divider my="sm" />
              <Flex gap="sm">
                <Text variant="eyebrow" color="ink.faint" flexShrink={0} pt="2px">
                  Why
                </Text>
                <Text fontSize="12.5px" color="ink.muted" lineHeight="1.6" whiteSpace="normal">
                  {finding.things_to_learn}
                </Text>
              </Flex>
            </>
          )}
        </Box>

        {hasMore && (
          <Box flexShrink={0} color="ink.faint" pt="2px" aria-hidden>
            {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </Box>
        )}
      </Flex>
    </ListRow>
  )
}
