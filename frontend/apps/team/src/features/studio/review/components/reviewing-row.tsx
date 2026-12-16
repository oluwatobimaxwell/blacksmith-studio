import { Flex } from '@chakra-ui/react'
import { Text, WorkingAvatar } from '@blacksmith/ui-kit'
import type { ActiveReview } from '@blacksmith/common/github'
import { agentMarkSrc } from '@/shared/utils/agent-mark-src'
import type { StudioBranch } from '../../utils/studio-branch'
import { useReviewingRow } from '../hooks/use-reviewing-row'
import { REVIEWING_CARD, REVIEWING_LINE } from '../utils/reviewing-row-looks'
import { OpeningRow } from './opening-row'

interface Props {
  projectId: string
  work: StudioBranch
  review: ActiveReview
  isCard: boolean
}

/** The reviewer at work on the pull request: their face ringed while they read, and the step they are on. */
export function ReviewingRow({ projectId, work, review, isCard }: Props) {
  const row = useReviewingRow(projectId, work, review, isCard)
  return (
    <OpeningRow
      look={isCard ? REVIEWING_CARD : REVIEWING_LINE}
      gap={isCard ? 'md' : 'sm'}
      label={`${row.title}, open the review`}
      onOpen={row.open}
    >
      <WorkingAvatar
        name={row.name}
        src={agentMarkSrc(row.avatarUrl, row.isReading)}
        size={isCard ? 'sm' : 'xs'}
        isWorking={row.isReading}
      />
      <Flex direction="column" flex={1} minW={0}>
        <Text fontSize={isCard ? '13px' : '12.5px'} fontWeight={600} color="ink" noOfLines={1}>
          {row.title}
        </Text>
        <Text fontSize="12px" color="ink.muted" noOfLines={1}>
          {row.detail}
        </Text>
      </Flex>
    </OpeningRow>
  )
}
