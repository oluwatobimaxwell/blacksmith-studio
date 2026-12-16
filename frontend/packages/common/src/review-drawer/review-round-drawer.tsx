import { Box, Flex } from '@chakra-ui/react'
import { Badge, Divider, DrawerPanel, Text } from '@blacksmith/ui-kit'
import type { TaskReviewRound } from '@blacksmith/api'
import { REVIEW_RESULT_META } from '../utils'
import { ReviewFinding } from './review-finding'
import { Severity } from '../review'

interface Props {
  round: TaskReviewRound | null
  onClose: () => void
}

/**
 * One review pass, opened.
 *
 * The reviewer's own words first, then what they found. Until this
 * existed both lived only in an email and on the pull request — a
 * reader working in the app could see that changes had been requested
 * and had to leave to find out what they were.
 *
 * A drawer rather than a centred modal: findings are a list that can
 * run long, and a reader works down them against the task behind, so
 * a panel at the edge beats a box over the middle. It is also the
 * shape a running review opens in, which is the other place review
 * detail lives.
 *
 * The verdict badge is the same badge, in the same colour, as the
 * thing that opened it. Opening should read as that thing getting
 * bigger, not as arriving somewhere new — and a reader who clicked
 * the red one is owed a red one.
 *
 * The findings are banded by severity rather than listed flat, and
 * each one is closed until it is wanted. A pass with eight notes on
 * it used to be eight cards of four paragraphs in the order the model
 * happened to emit them, which is the order it read the files in; a
 * reader had to hold the whole thing in their head to find out where
 * to start. Worst first, under a header that says how many, with only
 * the location and the claim showing, means the whole pass fits on a
 * screen and somebody with ten minutes can stop at the second band.
 */
export function ReviewRoundDrawer({ round, onClose }: Props) {
  const meta = round ? REVIEW_RESULT_META[round.result] : undefined
  const findings = round?.findings ?? []
  const bands = Severity.group(findings)

  return (
    <DrawerPanel
      isOpen={round !== null}
      onClose={onClose}
      placement="right"
      size="md"
      eyebrow="Code review"
      title="Review"
      subtitle={round ? formatWhen(round.posted_at) : undefined}
      titleEnd={
        round ? (
          <Badge intent={meta?.badgeIntent ?? 'neutral'} size="sm">
            {meta?.label ?? round.result}
          </Badge>
        ) : undefined
      }
    >
      {round && (
        <Flex direction="column" gap="lg">
          {meta && (
            <Text fontSize="13px" color="ink.muted" lineHeight="1.6">
              {meta.meaning}
            </Text>
          )}

          {round.summary_text && (
            <Box borderLeftWidth="2px" borderColor={meta?.tone ?? 'border.subtle'} pl="md">
              <Text fontSize="13.5px" color="ink" lineHeight="1.7">
                {round.summary_text}
              </Text>
            </Box>
          )}

          {bands.length > 0 && (
            <Flex direction="column" gap="lg">
              <Flex align="center" gap="sm">
                <Text variant="eyebrow" color="ink.faint">
                  {findings.length === 1 ? '1 finding' : `${findings.length} findings`}
                </Text>
                <Divider flex={1} />
              </Flex>

              {bands.map((band) => (
                <Flex key={band.key} direction="column" gap="sm">
                  <Flex align="center" gap="sm">
                    <Badge intent={band.intent} size="sm">
                      {band.label}
                    </Badge>
                    <Text fontSize="12px" color="ink.faint">
                      {band.findings.length}
                    </Text>
                  </Flex>

                  {band.findings.map((finding, index) => (
                    <ReviewFinding
                      // Findings are stored as a JSON list with no ids
                      // of their own, and the list never reorders — it
                      // is one frozen answer from one pass.
                      key={`${finding.file}:${finding.line}:${index}`}
                      finding={finding}
                    />
                  ))}
                </Flex>
              ))}
            </Flex>
          )}

          <Text fontFamily="mono" fontSize="11px" color="ink.faint">
            Read at {round.commit_sha.slice(0, 7)}
          </Text>
        </Flex>
      )}
    </DrawerPanel>
  )
}

/** The date a pass was posted, in the reader's own locale. */
function formatWhen(iso: string): string {
  const when = new Date(iso)
  if (Number.isNaN(when.getTime())) return ''
  return when.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}
