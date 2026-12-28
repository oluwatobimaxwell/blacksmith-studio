import { ArrowUpRight, GitMerge, GitPullRequest } from 'lucide-react'
import { Button, Link, Text } from '@blacksmith/ui-kit'
import { TaskStatusEnum, type SessionTicket } from '@blacksmith/api'
import { DetailRow } from '../../screen/components/details/detail-row'
import type { PrStatusState } from '../hooks/use-pr-status'

interface Props {
  ticket: SessionTicket
  pr: PrStatusState
}

/** A ticket's own pull request: its number opening it on GitHub, the ticket it is for, and Merge, which asks the
 *  teammate to merge it. Gone once the ticket is done. */
export function TicketPrRow({ ticket, pr }: Props) {
  return (
    <DetailRow
      icon={<GitPullRequest size={14} />}
      meta={
        ticket.status !== TaskStatusEnum.DONE && (
          <Button
            size="xs"
            variant="subtle"
            leftIcon={<GitMerge size={12} aria-hidden />}
            isLoading={pr.merge.asking === ticket.task_id}
            onClick={() => pr.merge.send(ticket.task_id)}
          >
            Merge
          </Button>
        )
      }
    >
      <Link
        href={ticket.pr_url ?? undefined}
        isExternal
        fontFamily="mono"
        fontSize="12.5px"
        display="inline-flex"
        alignItems="center"
        gap="2px"
        aria-label={`${ticket.code}'s pull request #${ticket.pr_number} on GitHub`}
      >
        #{ticket.pr_number}
        <ArrowUpRight size={12} aria-hidden />
      </Link>{' '}
      <Text as="span" color="ink.muted">
        {ticket.code}
      </Text>
    </DetailRow>
  )
}
