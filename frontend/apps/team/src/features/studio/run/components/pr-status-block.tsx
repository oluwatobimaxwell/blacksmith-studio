import type { ReactNode } from 'react'
import { ArrowUpRight, RotateCw } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { IconButton, Link, Text, Tooltip } from '@blacksmith/ui-kit'
import type { PrStatus } from '@blacksmith/api'
import { StateDot } from '../../screen/components/details/state-dot'
import { checkGroups, checksNote, mergeableCopy } from '../utils/pr-status-copy'
import { MERGE_TONE_COLOR } from '../utils/merge-tone'
import type { PrStatusState } from '../hooks/use-pr-status'
import { FailingChecks } from './failing-checks'
import { PrChecksSummary } from './pr-checks-summary'
import { PrMergeActions } from './pr-merge-actions'

interface Props {
  status: PrStatus
  /** Reading GitHub again, sending what failed to be fixed, and merging. */
  pr: PrStatusState
  /** The pull request on GitHub. */
  prUrl: string | null
  /** Inside the stage the work is on: no box of its own, under a hairline, the failing checks named rather than
   *  counted, sending them to be fixed being the stage's own button. */
  isInStage?: boolean
  /** Under its title, the review running on it, when one is. */
  review?: ReactNode
}

/** The pull request as it stands on GitHub: one line on whether it can merge, with its number opening it there, its
 *  checks at a glance, and at its foot the one thing to do next. */
export function PrStatusBlock({ status, pr, prUrl, isInStage = false, review }: Props) {
  const mergeable = mergeableCopy(status)
  const note = checksNote(status.checks)
  const groups = checkGroups(status.checks ?? [])

  return (
    <Flex
      direction="column"
      gap="md"
      p={isInStage ? 0 : 'md'}
      pt="md"
      borderRadius={isInStage ? undefined : 'lg'}
      bg={isInStage ? undefined : 'surface.paper'}
      borderTopWidth={isInStage ? '1px' : undefined}
      borderColor="border.subtle"
    >
      <Flex align="center" gap="sm" minH="24px">
        {mergeable && (
          <>
            <StateDot isLive={mergeable.tone === 'running'} color={MERGE_TONE_COLOR[mergeable.tone]} />
            <Text fontSize="13px" fontWeight={600} color="ink" flex={1} minW={0} noOfLines={1}>
              {mergeable.text}
            </Text>
          </>
        )}
        {prUrl && (
          <Link
            href={prUrl}
            isExternal
            ml="auto"
            display="inline-flex"
            alignItems="center"
            gap="2px"
            fontSize="12px"
            fontFamily="mono"
            color="ink.muted"
            flexShrink={0}
            _hover={{ color: 'ink', textDecoration: 'none' }}
            aria-label={`Pull request #${status.pr_number} on GitHub`}
          >
            #{status.pr_number}
            <ArrowUpRight size={12} aria-hidden />
          </Link>
        )}
        <Tooltip label="Check GitHub again">
          <IconButton
            size="xs"
            variant="ghost"
            ml={prUrl ? undefined : 'auto'}
            color="ink.faint"
            aria-label="Check GitHub again"
            icon={<RotateCw size={13} />}
            onClick={pr.refresh}
            isLoading={pr.isRefreshing}
          />
        </Tooltip>
      </Flex>
      {review}
      {note ? (
        <Text fontSize="12px" color="ink.muted">
          {note}
        </Text>
      ) : isInStage ? (
        <FailingChecks checks={status.checks ?? []} />
      ) : (
        <PrChecksSummary groups={groups} />
      )}
      <PrMergeActions status={status} pr={pr} prUrl={prUrl} canFixChecks={!isInStage} />
    </Flex>
  )
}
