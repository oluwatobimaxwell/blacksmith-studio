import { useCallback, useMemo } from 'react'
import { useAnswerAgentProposal, type ChatTarget } from '@/api/hooks/chat'
import { useLiveAgentProposals } from '@/api/ws-v2'

interface Args {
  projectId: string
  target: ChatTarget
  canAnswer: boolean
}

/** The changes the agent proposed, by id for the cards drawn where each was proposed, and confirming or declining the
 *  one that waits. The same object while nothing changes, so the cards drawn from it do not draw again. */
export function useStudioAgentProposals({ projectId, target, canAnswer }: Args) {
  const proposals = useLiveAgentProposals(projectId, target)
  const byId = useMemo(() => new Map(proposals.map((proposal) => [proposal.id, proposal])), [proposals])
  const { mutate, isPending, variables, errorMessage } = useAnswerAgentProposal(target)
  const answer = useCallback(
    (proposalId: string, isConfirmed: boolean) => mutate({ proposalId, isConfirmed }),
    [mutate],
  )
  const answeringId = isPending ? (variables?.proposalId ?? null) : null
  return useMemo(
    () => ({ byId, canAnswer, answer, answeringId, errorMessage }),
    [byId, canAnswer, answer, answeringId, errorMessage],
  )
}

export type StudioAgentProposals = ReturnType<typeof useStudioAgentProposals>
