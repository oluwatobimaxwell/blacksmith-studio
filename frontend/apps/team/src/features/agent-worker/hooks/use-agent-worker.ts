import { useMemo } from 'react'
import { chatOwnerId, chatScope, useChatHistory } from '@/api/hooks/chat'
import { useFlowChatMoves } from '@/api/hooks/flow'
import { useCurrentProject, useStableCallback } from '@/shared/hooks'
import { useLiveAgentProposals, useLiveMachines, useLiveRunMessages, useLiveRuns, useLiveRunTyping } from '@/api/ws-v2'
import { useRunControls } from '@/features/studio/run/hooks/use-run-controls'
import { useSidePanel } from '@/features/studio/side-panel/hooks/use-side-panel'
import { useStudioComposer } from '@/features/studio/composer/hooks/use-studio-composer'
import { useChangesOnPush } from '@/features/studio/review/hooks/use-changes-on-push'
import { useCodeFromMachine } from '@/features/studio/code/hooks/use-code-from-machine'
import { useTimeline } from '@/features/studio/conversation/hooks/use-timeline'
import { runWaiting } from '@/features/studio/conversation/utils/run-waiting'
import { skillActions } from '@/features/studio/composer/utils/skill-actions'
import { waitingReason } from '@/features/studio/conversation/utils/waiting-reason'
import type { StudioCast } from '@/features/studio/run/utils/run-clock/studio-cast'
import { useRunDrawer } from '@/shared/components/run-drawer'
import type { AgentWorkerAccess, AgentWorkerWaiting } from '../utils/agent-worker-access'
import type { AgentSubject } from '../utils/agent-subject'
import type { AgentWorkerConfig } from '../utils/agent-worker-config'
import { withinHistory } from '../utils/within-history'
import { useChatView } from '@blacksmith/common/chat-view'
import { useSessionCast } from './use-session-cast'

interface Args {
  projectId: string
  subject: AgentSubject
  projectName: string
  config: AgentWorkerConfig
  /** A ticket's chat: who may use it and which of its chats is current. Left out, the person's own chat, theirs. */
  access?: AgentWorkerAccess
  /** Who is in it, where that is not you and the teammate, as on a ticket, which its owner and QA are in. */
  cast?: StudioCast
  /** On a ticket: the ticket and the reader's say, for why a turn waits and asking again. */
  waitingOn?: AgentWorkerWaiting
}

/** The agent at work, on the person's chat with no ticket or on a ticket's own: its turns, messages, composer and
 *  machine, each message told the page it is sent from. */
export function useAgentWorker({ projectId, subject, projectName, config, access, cast: castOf, waitingOn }: Args) {
  // One target a chat: a subject is drawn afresh each render, and the chat's live channels follow the target.
  const target = useMemo(() => subject.work.target, [subject.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const scope = useMemo(() => chatScope(target), [target])
  const session = useSessionCast(projectId, subject.teammateSlug)
  const { teammate, currentUserId } = session
  const cast = castOf ?? session.cast
  const canChat = access?.canChat ?? true

  const history = useChatHistory(target)
  const liveRuns = useLiveRuns(projectId, scope, history.runs)
  const liveMessages = useLiveRunMessages(projectId, scope, history.messages)
  const runs = useMemo(() => withinHistory(liveRuns, history.runs, history.start), [liveRuns, history.runs, history.start])
  const messages = useMemo(
    () => withinHistory(liveMessages, history.messages, history.start),
    [liveMessages, history.messages, history.start],
  )
  const typing = useLiveRunTyping(projectId, scope)
  const proposals = useLiveAgentProposals(projectId, target)
  const run = runs[runs.length - 1] ?? null
  const machines = useLiveMachines(projectId, target)
  // The branch's code and change are read again as the teammate writes and pushes, wherever the chat is shown.
  useChangesOnPush(target, runs)
  useCodeFromMachine(projectId, target)

  const controls = useRunControls({ target, run })
  const view = useChatView()
  const composer = useStudioComposer({
    target,
    teammateName: cast.teammate.name,
    canChat,
    hasTeammate: access?.hasTeammate ?? true,
    messages,
    view,
  })
  // A ticket's timeline is its current chat's turns: an earlier chat's are not this one's.
  const chatRuns = useMemo(
    () => (access ? runs.filter((each) => access.chatId !== null && each.chat === access.chatId) : runs),
    [access, runs],
  )
  const { project } = useCurrentProject()
  const moves = useFlowChatMoves(projectId, target, project?.is_flow === true)
  const items = useTimeline({ runs: chatRuns, messages, proposals, typing, pending: composer.pending, moves })
  const working = useRunDrawer()
  const panel = useSidePanel(chatOwnerId(target), items)
  const quickActions = useMemo(
    () => skillActions(composer.fillCommand, config.skills.commands),
    [composer.fillCommand, config.skills.commands],
  )
  // Kept the same until why it waits changes: it reaches every turn in the chat, each memoized.
  const reason = waitingReason({
    run,
    taskId: waitingOn?.taskId,
    others: working?.runs.rows ?? [],
    teammateName: cast.teammate.name,
  })
  const tryAgain = useStableCallback(() => controls.tryAgain())
  const canTryAgain = waitingOn?.canDecide ?? true
  const waiting = useMemo(
    () => runWaiting(reason, { tryAgain, isTryingAgain: controls.isTryingAgain }, canTryAgain),
    [reason, tryAgain, controls.isTryingAgain, canTryAgain],
  )

  return {
    target,
    /** The chat's branch, for its files and its change. */
    work: subject.work,
    /** The turns loaded so far, oldest first, and the messages among them: the newest, and older ones on asking. */
    runs,
    messages,
    /** Its history is still on its way. */
    isLoading: history.isLoading,
    /** Whether older turns are still to load, and loading them. */
    older: history.older,
    /** The teammate the chat is with. */
    teammate,
    /** The latest turn, or null. */
    run,
    intro: config.intro(projectName, cast.teammate.name),
    skills: config.skills,
    cast,
    currentUserId,
    items,
    /** The changes the teammate proposed in the chat, as each stands now. */
    proposals,
    composer,
    controls,
    panel,
    quickActions,
    /** The chat's sandboxes, with each working one's CPU and memory. */
    machines,
    waiting,
  }
}

export type AgentWorkerState = ReturnType<typeof useAgentWorker>
