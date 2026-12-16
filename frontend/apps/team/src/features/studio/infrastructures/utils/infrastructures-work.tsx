import { ScrollText, Settings2 } from 'lucide-react'
import type { AgentProposal } from '@blacksmith/api'
import type { LogSnippet } from '@blacksmith/common/log-snippet'
import type { ChatWorkArea } from '../../chat-work/utils/chat-work'
import { countSummary } from '../../chat-work/utils/count-summary'
import { agentProposalBadge } from '../../conversation/utils/agent-proposal-badge'
import { proposalEnvironment } from './proposal-environment'

/** The chat's infrastructure work as a section of its details: the changes its agent proposed, how each stands, then
 *  the log lines handed to it, each opened in the Infrastructures tab, a change at the environment it is to. */
export function infrastructuresWork(
  proposals: readonly AgentProposal[],
  logs: readonly LogSnippet[],
  open: ((environmentId?: string) => void) | null,
): ChatWorkArea {
  const opener = (environmentId?: string) => (open ? () => open(environmentId) : undefined)
  return {
    id: 'infrastructures',
    label: 'Infrastructures',
    summary: countSummary([
      [proposals.length, 'change'],
      [logs.length, 'log'],
    ]),
    items: [
      ...proposals.map((proposal) => ({
        key: proposal.id,
        icon: <Settings2 size={15} />,
        label: proposal.title || 'Change the environment',
        meta: agentProposalBadge(proposal).label,
        open: opener(proposalEnvironment(proposal) || undefined),
      })),
      ...logs.map((log, index) => ({
        key: `${log.title}:${log.range}:${index}`,
        icon: <ScrollText size={15} />,
        label: log.title,
        meta: log.range,
        open: opener(),
      })),
    ],
  }
}
