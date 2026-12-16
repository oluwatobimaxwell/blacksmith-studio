import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { ReviewState } from '../github'
import { useElapsedSince } from '../hooks'
import { formatElapsed } from '../utils'
import { REVIEW_STATE_COPY, ReviewStateIcon } from './review-status'

interface Props {
  state: ReviewState
  since: number | null
}

/**
 * The one line the strip could never say.
 *
 * Waiting and reading are different facts and the reader can act on
 * the difference — a queued review is stopped for free, a reading one
 * has already spent something. The elapsed clock is what turns "it is
 * working" into "it has been working for four minutes", which is the
 * difference between reassurance and a reason to intervene.
 */
export function ReviewStateLine({ state, since }: Props) {
  const elapsed = useElapsedSince(since)
  const copy = REVIEW_STATE_COPY[state]

  return (
    <Flex direction="column" gap="xs" minW={0}>
      <Flex align="center" gap="sm" minW={0}>
        <Flex align="center" color="ink.muted" flexShrink={0}>
          <ReviewStateIcon state={state} />
        </Flex>
        <Text fontSize="13.5px" fontWeight={600} color="ink">
          {copy.label}
        </Text>
        {elapsed !== null && (
          <Text
            as="span"
            fontFamily="mono"
            fontSize="12px"
            color="ink.faint"
            sx={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {formatElapsed(elapsed)}
          </Text>
        )}
      </Flex>
      <Text fontSize="12.5px" color="ink.muted" lineHeight="1.5">
        {copy.detail}
      </Text>
    </Flex>
  )
}
