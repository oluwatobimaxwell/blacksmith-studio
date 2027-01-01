import { isTurnAtWork } from '../utils/is-turn-at-work'
import { turnSegments } from '../utils/turn-segments'
import { type TurnItem } from '../utils/timeline-types'
import type { PanelSelection } from '../../side-panel/hooks/use-side-panel'
import { TodoChecklist } from './todo-list/todo-checklist'
import { QaChecklistCard } from '../../qa/components/qa/qa-checklist-card'
import { TestCasesCard } from './test-cases-card'
import { InterruptedLine } from './interrupted-line'
import { QuestionCard } from './question/question-card'
import { PlanCard } from './plan/plan-card'
import { ServerCommandCard } from './server-command/server-command-card'
import { ProposalInTurn } from './agent-proposal/proposal-in-turn'
import { PreviewStepCard } from './preview-step/preview-step-card'
import { ArtifactStepCard } from './artifact-step/artifact-step-card'
import { AppStepCard } from './app-step/app-step-card'
import { FlowStepCard } from './flow-step'
import { TestCaseSegment, TestingStepCard } from './testing-step'
import { GithubReconnectCard } from './github-step'
import { CardList } from './card-list'
import { ProseBlock } from './prose-block'
import { ToolLines } from './tool-lines'
import { ToolCardSegment } from './tool-card-segment'

interface Props {
  turn: TurnItem
  /** The id of the work under way, if any. */
  liveId: string | null
  teammateName: string
  prUrl: string | null
  selectedId: string | null
  onSelect: (selection: PanelSelection) => void
}

/** A turn's blocks in order, as the CLI reads: what was said, the tool calls between, the skills it took up, what it
 *  asked, the commands it asked to run on the server, the steps of getting the work showing in Previews, the artifacts it wrote, its work on
 *  the chat's apps, the changes it proposed, and what it came to, each where it happened; how the chat's test cases
 *  stand right after the skill that last wrote them. */
export function TurnSegmentsView({ turn, liveId, teammateName, prUrl, selectedId, onSelect }: Props) {
  return (
    <>
      {turnSegments(turn.blocks).map((segment) => {
        switch (segment.type) {
          case 'prose':
            return <ProseBlock key={segment.block.id} text={segment.block.text} isTyping={segment.block.isTyping} />
          case 'tools':
            return (
              <ToolLines
                key={segment.block.id}
                turn={turn}
                block={segment.block}
                isLive={liveId === segment.block.id}
                selectedId={selectedId}
                onSelect={onSelect}
              />
            )
          case 'checklist':
            return <QaChecklistCard key={segment.block.id} run={segment.block.run} />
          case 'question':
            return (
              <QuestionCard key={segment.block.id} questionRef={segment.block.ref} question={segment.block.question} />
            )
          case 'plan':
            return <PlanCard key={segment.block.id} planRef={segment.block.ref} plan={segment.block.plan} />
          case 'server-command':
            return <ServerCommandCard key={segment.block.id} id={segment.block.id} ask={segment.block.ask} />
          case 'preview':
            return (
              <PreviewStepCard
                key={segment.block.id}
                runId={segment.block.runId}
                callRef={segment.block.ref}
                at={segment.block.at}
                step={segment.block.step}
                isRunLive={turn.isLive}
              />
            )
          case 'artifact':
            return (
              <ArtifactStepCard
                key={segment.block.id}
                runId={segment.block.runId}
                callRef={segment.block.ref}
                step={segment.block.step}
                isRunLive={turn.isLive}
                answer={segment.block.answer}
              />
            )
          case 'flow':
            return (
              <FlowStepCard
                key={segment.block.id}
                runId={segment.block.runId}
                callRef={segment.block.ref}
                step={segment.block.step}
                isRunLive={turn.isLive}
              />
            )
          case 'testing':
            return <TestingStepCard key={segment.block.id} block={segment.block} isRunLive={turn.isLive} />
          case 'test-case':
            return (
              <TestCaseSegment
                key={segment.id}
                latest={segment.tries.at(-1) ?? null}
                tries={segment.tries.length}
                mark={segment.mark}
                isRunLive={turn.isLive}
              />
            )
          case 'todo':
            return (
              <TodoChecklist key={segment.block.id} tasks={segment.block.tasks} isTurnAtWork={isTurnAtWork(turn)} />
            )
          case 'github':
            return <GithubReconnectCard key={segment.block.id} teammateName={teammateName} />
          case 'app':
            return (
              <AppStepCard
                key={segment.block.id}
                turn={turn}
                block={segment.block}
                isLive={liveId === segment.block.id}
                selectedId={selectedId}
                onSelect={onSelect}
              />
            )
          case 'skill':
            // The skill itself is not shown; the test cases it wrote are, under its latest round.
            return segment.block.drawsCases ? <TestCasesCard key={segment.block.id} /> : null
          case 'proposal':
            return <ProposalInTurn key={segment.block.id} proposalId={segment.block.proposalId} />
          case 'interrupted':
            return <InterruptedLine key={segment.block.id} />
          case 'tool-card':
            return <ToolCardSegment key={segment.block.id} call={segment.block.call} message={segment.block.message} />
          case 'cards':
            return <CardList key={segment.id} blocks={segment.blocks} teammateName={teammateName} prUrl={prUrl} />
        }
      })}
    </>
  )
}
