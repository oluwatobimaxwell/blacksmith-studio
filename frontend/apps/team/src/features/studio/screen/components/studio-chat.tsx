import type { ReactNode } from 'react'
import { BrowserNoticesOffer } from '@blacksmith/common/notifications'
import type { ChatTarget } from '@/api/hooks/chat'
import type { RunControls } from '../../run/hooks/use-run-controls'
import type { PanelSelection } from '../../side-panel/hooks/use-side-panel'
import type { StudioComposer as ComposerState } from '../../composer/hooks/use-studio-composer'
import { useStudioQuestions } from '../../conversation/hooks/use-studio-questions'
import { useStudioSuggestion } from '../../conversation/hooks/use-studio-suggestion'
import { useStudioServerCommands } from '../../conversation/hooks/use-studio-server-commands'
import { useStudioAgentProposals } from '../../conversation/hooks/use-studio-agent-proposals'
import { AgentProposalsContext } from '../../conversation/components/agent-proposal/agent-proposals-context'
import { PreviewStepsProvider } from '../../conversation/components/preview-step/preview-steps-provider'
import { type ChatIntro } from '../../conversation/utils/chat-intro'
import { type ChatSkills } from '../../composer/utils/skill-commands'
import { type QuickAction } from '../../composer/utils/quick-action'
import { type RunWaiting } from '../../conversation/utils/run-waiting'
import { type StudioCast } from '../../run/utils/run-clock/studio-cast'
import { type TimelineItem } from '../../conversation/utils/timeline-types'
import type { StudioBranch } from '../../utils/studio-branch'
import { GithubReconnectBanner } from '../../composer/components/github-reconnect-banner'
import { MachineNoticeCard } from '../../composer/components/machine-notice-card'
import { useMachineNotice } from '../../composer/hooks/use-machine-notice'
import { useWorkingTodo } from '../../composer/hooks/use-working-todo'
import { TaskListNotice } from '../../composer/components/task-list-notice'
import { StageWorkNotice } from '../../composer/components/stage-work-notice'
import { useStageAtWork } from '../../composer/hooks/use-stage-at-work'
import { useStageContinue } from '../../composer/hooks/use-stage-continue'
import { subAgentName } from '../../conversation/utils/sub-agent-state'
import type { SandboxMachine } from '@blacksmith/api'
import { TicketChoiceCard } from '../../composer/components/ticket-choice-card'
import { PlanningMarker } from '../../composer/components/planning-marker'
import { StudioComposer } from '../../composer/components/studio-composer'
import { ChatSurface } from '../../conversation/components/chat-surface'
import { StageBoxContext } from '../../conversation/components/stage-box-context'
import { WaitingCard } from '../../conversation/components/waiting-card'
import { useStageBoxLines } from '../../conversation/hooks/use-stage-box-lines'
import type { OlderMessages } from '../../conversation/components/conversation'
import { ReviewingLine } from '../../review/components/reviewing-line'
import { EmptyConversation } from '../../conversation/components/empty/empty-conversation'
import { QuestionsContext } from '../../conversation/components/question/questions-context'
import { ServerCommandsContext } from '../../conversation/components/server-command/server-commands-context'

interface Props {
  projectId: string
  target: ChatTarget
  /** Its branch, for the composer's base branch picker. */
  work: StudioBranch
  /** What the empty chat opens with. */
  intro: ChatIntro
  /** The skills this chat offers. */
  skills: ChatSkills
  prUrl: string | null
  items: readonly TimelineItem[]
  /** Its messages are still on their way. */
  isLoading?: boolean
  /** Its older turns, loaded on asking. */
  older?: OlderMessages
  cast: StudioCast
  composer: ComposerState
  controls: RunControls
  currentUserId: number | null
  waiting: RunWaiting | null
  /** The chat's sandboxes, kept current, for the note over the composer when its machine is not well. */
  machines: SandboxMachine[]
  selectedId: string | null
  onSelect: (selection: PanelSelection) => void
  quickActions: readonly QuickAction[]
  /** At the chat's head, where it came from, such as the plain chat it was started from. */
  header?: ReactNode
  /** Under the empty chat, things to start from. */
  emptyBelow?: ReactNode
}

/** A code chat: the shared chat surface with what only a code chat has around it, its questions, server commands,
 *  proposals and previews, and over its composer the banners about its branch and its planning. */
export function StudioChat({
  projectId,
  target,
  work,
  isLoading,
  older,
  intro,
  skills,
  prUrl,
  items,
  cast,
  composer,
  controls,
  currentUserId,
  waiting,
  machines,
  selectedId,
  onSelect,
  quickActions,
  header,
  emptyBelow,
}: Props) {
  const questions = useStudioQuestions({ target, items, canAnswer: !composer.isDisabled })
  const machineNotice = useMachineNotice(machines, cast.teammate.name)
  const workingTodo = useWorkingTodo(items)
  const stageWork = useStageAtWork(items)
  const stageContinue = useStageContinue(stageWork?.taskId ?? '')
  const stageLines = useStageBoxLines(stageWork)
  const serverCommands = useStudioServerCommands({ projectId, target, items, canAnswer: !composer.isDisabled })
  const agentProposals = useStudioAgentProposals({ projectId, target, canAnswer: !composer.isDisabled })
  const suggestion = useStudioSuggestion(items)
  const input = (
    <StudioComposer
      projectId={projectId}
      composer={composer}
      controls={controls}
      teammate={cast.teammate}
      target={target}
      work={work}
      quickActions={quickActions}
      isAnswering={questions.openRefs.length > 0}
      suggestion={suggestion}
      placeholder={stageWork ? `Message ${subAgentName(stageWork.item)}` : undefined}
    />
  )

  const empty = (
    <EmptyConversation
      intro={intro}
      starters={skills.starters}
      teammate={cast.teammate}
      header={header}
      composer={input}
      onStart={composer.isDisabled ? undefined : composer.fillCommand}
      below={emptyBelow}
    />
  )
  return (
    <QuestionsContext.Provider value={questions}>
      <ServerCommandsContext.Provider value={serverCommands}>
        <AgentProposalsContext.Provider value={agentProposals}>
          <PreviewStepsProvider projectId={projectId} target={target} work={work}>
            <StageBoxContext.Provider value={stageLines}>
              <ChatSurface
                items={items}
                isLoading={isLoading}
                older={older}
                cast={cast}
                currentUserId={currentUserId}
                prUrl={prUrl}
                waiting={waiting}
                selectedId={selectedId}
                onSelect={onSelect}
                outbox={composer.outbox}
                onResend={composer.isDisabled ? null : composer.send}
                header={header}
                footer={<ReviewingLine projectId={projectId} work={work} isCard />}
                empty={empty}
                composer={input}
                aboveComposer={
                  <>
                    {!waiting && <MachineNoticeCard notice={machineNotice} />}
                    {waiting && stageWork?.isQueued ? (
                      <WaitingCard waiting={waiting} />
                    ) : (
                      <StageWorkNotice
                        stage={stageWork}
                        send={composer.isDisabled ? null : composer.sendMessage}
                        onContinue={stageContinue.proceed}
                        isContinuing={stageContinue.isContinuing}
                        onSelect={onSelect}
                      />
                    )}
                    <TaskListNotice tasks={workingTodo} />
                    {!composer.isDisabled && <GithubReconnectBanner teammateName={cast.teammate.name} />}
                    <BrowserNoticesOffer isWorking={controls.isReplying} teammateName={cast.teammate.name} />
                    <TicketChoiceCard choice={composer.ticketChoice} />
                    {questions.isPlanning && <PlanningMarker />}
                  </>
                }
              />
            </StageBoxContext.Provider>
          </PreviewStepsProvider>
        </AgentProposalsContext.Provider>
      </ServerCommandsContext.Provider>
    </QuestionsContext.Provider>
  )
}
