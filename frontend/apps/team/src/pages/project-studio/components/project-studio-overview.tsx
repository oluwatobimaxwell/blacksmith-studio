import { Box } from '@chakra-ui/react'
import { Flex } from '@blacksmith/ui-kit'
import { Status567Enum, type ProjectSession, type RunConnector, type SandboxMachine } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common/utils'
import { DesignReviewStrip } from '@/features/studio/design/components/design-review/design-review-strip'
import { CodeSection } from '@/features/studio/run/components/code-section'
import { AppsSection } from '@/features/studio/run/components/apps-section'
import { ConnectorsSection } from '@/features/studio/run/components/connectors-section'
import { MachineSection } from '@/features/studio/run/components/machines/machine-section'
import { PrNotOpened } from '@/features/studio/run/components/pr-not-opened'
import { PrStatusBlock } from '@/features/studio/run/components/pr-status-block'
import { CodeReviewStrip } from '@/features/studio/review/components/code-review-strip'
import { RequestReviewRow } from '@/features/studio/review/components/request-review-row'
import { ReviewingLine } from '@/features/studio/review/components/reviewing-line'
import type { BranchSyncState } from '@/features/studio/run/hooks/use-branch-sync'
import type { PrStatusState } from '@/features/studio/run/hooks/use-pr-status'
import type { EnvironmentLinks } from '@/features/studio/run/utils/environment-links'
import { StatusSummary } from '@/features/studio/screen/components/details/status-summary'
import type { StudioStatus } from '@/features/studio/screen/utils/studio-status'
import type { StudioBranch } from '@/features/studio/utils/studio-branch'
import { DetailSection } from '@/features/studio/screen/components/details/detail-section'
import { SessionTicketsSection } from '@/features/studio/tickets/components/session-tickets-section'
import { ChatWorkSection } from '@/features/studio/chat-work/components/chat-work-section'
import type { ChatWorkArea } from '@/features/studio/chat-work/utils/chat-work'

interface Props {
  session: ProjectSession
  /** The branch, its base and the pull request on GitHub. */
  links: EnvironmentLinks
  work: StudioBranch
  status: StudioStatus
  machines: SandboxMachine[]
  branch: BranchSyncState
  /** Changes, opened beside the chat, and how many files. */
  changes: { onOpen: () => void; count: number }
  pr: PrStatusState
  /** Each ticket went out in a pull request of its own, shown under it: the chat has none to open. */
  isOutPerTicket: boolean
  projectId: string
  /** The connectors the open session loaded, or null with none open. */
  sessionConnectors: readonly RunConnector[] | null
  /** What the chat worked on in the studio's other tabs, a section each. */
  chatWork: readonly ChatWorkArea[]
}

/** The chat at a glance, in the order it is acted on: where it stands, its pull request once its branch has changes
 *  (what needs you, when anything does, or opening one), the tickets it has worked, what it worked on in the other tabs (artifacts, infrastructures, security), its code and what it changed, the Studio apps it works on, the machine it runs on, and the connectors the agent
 *  can use. The design review is a line of the pull request, being part of the work it holds. The chat itself has no ticket to accept, so its pull request merges once it can. */
export function ProjectStudioOverview({
  session,
  links,
  work,
  status,
  machines,
  branch,
  changes,
  pr,
  isOutPerTicket,
  projectId,
  sessionConnectors,
  chatWork,
}: Props) {
  return (
    <Flex direction="column" px="lg" pt="lg" pb="xl">
      <Box pb="md">
        <StatusSummary status={status} since={`Started ${formatRelativeTime(session.created_at)}`} />
      </Box>
      {(pr.status || (changes.count > 0 && !isOutPerTicket)) && (
        <DetailSection
          id="pull-request"
          label="Pull request"
          summary={pr.status ? `#${pr.status.pr_number}` : 'Not opened'}
        >
          {pr.status ? (
            <PrStatusBlock
              status={pr.status}
              pr={pr}
              prUrl={session.github_pr_url || null}
              review={
                <>
                  <ReviewingLine
                    projectId={projectId}
                    work={work}
                    idle={pr.status.status === Status567Enum.OPEN && <RequestReviewRow sessionId={session.id} />}
                  />
                  <CodeReviewStrip target={work.target} />
                  <DesignReviewStrip target={work.target} />
                </>
              }
            />
          ) : (
            <>
              <PrNotOpened />
              <CodeReviewStrip target={work.target} />
              <DesignReviewStrip target={work.target} />
            </>
          )}
        </DetailSection>
      )}
      <SessionTicketsSection sessionId={session.id} />
      {chatWork.map((area) => (
        <ChatWorkSection key={area.id} area={area} />
      ))}
      <CodeSection {...links} sync={branch} changes={changes} />
      <AppsSection session={session} />
      <MachineSection machines={machines} rebuild={work.target} />
      <ConnectorsSection projectId={projectId} session={sessionConnectors} />
    </Flex>
  )
}
