import type { ReactNode } from 'react'
import type { Sprint, Task, TaskLink, TaskStatusEnum } from '@blacksmith/api'
import type { TaskQaChecklist } from '@/shared/components/qa-checklist'
import { useFlowDraftApproval } from '../hooks/use-flow-draft-approval'
import { useTaskProgress } from '../hooks/use-task-progress'
import { developmentSteps, flowCodeSteps, flowTrack } from '../utils'
import type { TaskChat } from '../utils/task-chat'
import { IntentSection } from './flow-drafts'
import { TaskDetails } from './task-details'
import { TaskDevelopment } from './task-development'
import { TaskLayout } from './task-layout'
import { TaskStatusBand } from './task-status-band'
import { AgentHandOff } from './agent-hand-off'
import { TaskWork } from './task-work'

interface Props {
  task: Task
  sprint: Sprint | undefined
  projectId: string
  currentUserId: number | null
  isReadOnly: boolean
  onChangeStatus: (status: TaskStatusEnum) => void
  linkHref: (link: TaskLink) => string
  /** The discussion, under the brief. */
  tabs: ReactNode
  /** Shown beside another chat: the next step puts the ticket in that one, rather than opening its own studio. */
  chat?: TaskChat
  /** Whether its facts' rail is shown beside the work, as the bar above says. */
  isRailOpen: boolean
  /** How far its test cases have got, for Flow's Test stage. */
  tests: TaskQaChecklist['progress']
}

/** A loaded ticket: the work beside its facts' rail, with what is happening on it read once for the band and the
 *  rows. */
export function TaskBody({
  task,
  sprint,
  projectId,
  currentUserId,
  isReadOnly,
  onChangeStatus,
  linkHref,
  tabs,
  chat,
  isRailOpen,
  tests,
}: Props) {
  const drafts = useFlowDraftApproval(task, isReadOnly)
  const progress = useTaskProgress({ task, projectId, isReadOnly, onChangeStatus, chat, drafts })
  const details = (
    <TaskDetails
      task={task}
      sprint={sprint}
      projectId={projectId}
      currentUserId={currentUserId}
      isReadOnly={isReadOnly}
      onChangeStatus={onChangeStatus}
      linkHref={linkHref}
      development={
        drafts.isFlow ? (
          <>
            <TaskDevelopment title="Flow" steps={flowTrack(task, drafts.drafts, tests)} />
            <TaskDevelopment title="Code" steps={flowCodeSteps(progress.steps, task.status)} menus={progress.menus} />
          </>
        ) : (
          <TaskDevelopment title="Development" steps={developmentSteps(progress.steps)} menus={progress.menus} />
        )
      }
    />
  )
  return (
    <>
      <TaskLayout
        main={
          <TaskWork
            task={task}
            status={
              progress.nextStep && (
                <TaskStatusBand
                  step={progress.nextStep}
                  speaker={progress.speaker}
                  onRun={progress.run}
                  footer={progress.promptsTeammate && <AgentHandOff task={task} onAssigned={progress.openStudio} />}
                />
              )
            }
            tabs={tabs}
            drafts={drafts.showsIntent && <IntentSection text={drafts.intent?.text ?? ''} editor={drafts.editor} />}
          />
        }
        rail={details}
        isRailOpen={isRailOpen}
      />
      {progress.dialogs}
    </>
  )
}
