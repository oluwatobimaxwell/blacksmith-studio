import { Box } from '@chakra-ui/react'
import { Flex } from '@blacksmith/ui-kit'
import type { ProjectSession, RunConnector, SandboxMachine } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common/utils'
import { CodeSection } from '@/features/studio/run/components/code-section'
import { AppsSection } from '@/features/studio/run/components/apps-section'
import { ConnectorsSection } from '@/features/studio/run/components/connectors-section'
import { MachineSection } from '@/features/studio/run/components/machines/machine-section'
import { TicketBranch } from '@/features/studio/run/components/ticket-branch'
import type { BranchSyncState } from '@/features/studio/run/hooks/use-branch-sync'
import type { PrStatusState } from '@/features/studio/run/hooks/use-pr-status'
import type { EnvironmentLinks } from '@/features/studio/run/utils/environment-links'
import type { ChatBranches } from '@/features/studio/run/utils/ticket-branches'
import { StatusSummary } from '@/features/studio/screen/components/details/status-summary'
import type { StudioStatus } from '@/features/studio/screen/utils/studio-status'
import type { StudioBranch } from '@/features/studio/utils/studio-branch'
import { SessionTicketsSection } from '@/features/studio/tickets/components/session-tickets-section'
import { ChatWorkSection } from '@/features/studio/chat-work/components/chat-work-section'
import type { ChatWorkArea } from '@/features/studio/chat-work/utils/chat-work'
import { ChatPullRequest } from './chat-pull-request'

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
  /** The tickets' own pull requests, on the chat's branch and on others. */
  branches: ChatBranches
  /** Opens Changes on another of the chat's branches, by name. */
  onViewBranchChanges: (branch: string) => void
  projectId: string
  /** The connectors the open session loaded, or null with none open. */
  sessionConnectors: readonly RunConnector[] | null
  /** What the chat worked on in the studio's other tabs, a section each. */
  chatWork: readonly ChatWorkArea[]
}

/** The chat at a glance: where it stands, the tickets it has worked, its code (each branch with its pull request, and
 *  what it changed), what it worked on in the other tabs, the machine it runs on, and, when it has any, the Studio apps
 *  it works on and the connectors the agent can use. */
export function ProjectStudioOverview({
  session,
  links,
  work,
  status,
  machines,
  branch,
  changes,
  pr,
  branches,
  onViewBranchChanges,
  projectId,
  sessionConnectors,
  chatWork,
}: Props) {
  return (
    <Flex direction="column" px="lg" pt="lg" pb="xl">
      <Box pb="md">
        <StatusSummary status={status} since={`Started ${formatRelativeTime(session.created_at)}`} />
      </Box>
      <SessionTicketsSection sessionId={session.id} />
      <CodeSection
        {...links}
        sync={branch}
        changes={changes}
        pullRequest={
          <ChatPullRequest
            session={session}
            projectId={projectId}
            work={work}
            pr={pr}
            tickets={branches.own}
            hasChanges={changes.count > 0}
          />
        }
        otherBranches={branches.others.map((other) => (
          <TicketBranch
            key={other.branch.name}
            branch={other.branch}
            tickets={other.tickets}
            pr={pr}
            onViewChanges={() => onViewBranchChanges(other.branch.name)}
          />
        ))}
      />
      {chatWork.map((area) => (
        <ChatWorkSection key={area.id} area={area} />
      ))}
      <MachineSection machines={machines} rebuild={work.target} />
      <AppsSection session={session} />
      <ConnectorsSection projectId={projectId} session={sessionConnectors} />
    </Flex>
  )
}
